import { Body, Controller, Get, HttpCode, NotFoundException, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { contactSchema, PLAZO_PQR_DIAS, sumarDiasHabiles, LABELS } from '@travelcol/contracts';
import { env } from '../../config/env';
import { AppRequest, Public } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { humanCode } from '../../common/crypto';
import { PrismaService } from '../../common/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const ticketStatusSchema = z
  .object({ radicado: z.string().trim().toUpperCase().regex(/^PQR-[A-Z0-9]{6,12}$/, 'Radicado inválido'), email: z.email().trim().toLowerCase() })
  .strict();
const legalQuery = z.object({ type: z.enum(['TERMS', 'PRIVACY', 'CANCELLATION', 'PROVIDER_TERMS']) }).strict();

@ApiTags('Soporte y legal')
@Public()
@Controller()
export class SupportController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** PQR y solicitudes de titulares de datos: genera radicado consultable. */
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('support/tickets')
  @ApiZodBody(contactSchema)
  async create(@Body(new ZodPipe(contactSchema)) body: z.output<typeof contactSchema>, @Req() req: AppRequest) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        radicado: `PQR-${humanCode(8)}`,
        userId: req.user?.id ?? null,
        fullName: body.fullName,
        email: body.email,
        phone: body.phone,
        type: body.type,
        subject: body.subject,
        message: body.message,
      },
    });
    await this.notifications.notifyAdmins({ type: 'TICKET_CREATED', title: 'Nuevo radicado PQR', body: `${ticket.radicado} · ${body.subject}`, link: '/admin/pqr' });
    const dueDate = sumarDiasHabiles(ticket.createdAt, PLAZO_PQR_DIAS[body.type]);
    const tipo = LABELS.pqrType[body.type];
    await this.notifications.queueEmail(body.email, 'PQR_RECEIVED', `Recibimos tu solicitud ${ticket.radicado}`, {
      Radicado: ticket.radicado, Tipo: tipo, Asunto: body.subject, 'Respuesta a más tardar': dueDate, link: '/contacto#consultar',
    }, undefined, 'peticion');
    // Copia al equipo (correo público de la empresa o el de alertas), para no depender de entrar al panel.
    const equipo = env().EMPRESA_CORREO || env().ALERTAS_CORREO;
    if (equipo) {
      await this.notifications.queueEmail(equipo, 'PQR_TEAM', `[PQR] ${ticket.radicado} · ${tipo}: ${body.subject}`.slice(0, 200), {
        Radicado: ticket.radicado, Tipo: tipo, Nombre: body.fullName, Correo: body.email, Celular: body.phone, Asunto: body.subject,
        Mensaje: body.message.slice(0, 1500), 'Responder a más tardar': dueDate, link: '/admin/pqr',
      });
    }
    return { radicado: ticket.radicado, dueDate };
  }

  /** Estado de un radicado. Exige el correo con que se radicó (evita que se consulten radicados ajenos). */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('support/tickets/status')
  @HttpCode(200)
  @ApiZodBody(ticketStatusSchema)
  async status(@Body(new ZodPipe(ticketStatusSchema)) q: z.output<typeof ticketStatusSchema>) {
    const t = await this.prisma.supportTicket.findUnique({ where: { radicado: q.radicado } });
    if (!t || t.email.toLowerCase() !== q.email) throw new NotFoundException('No encontramos un radicado con ese número y correo');
    return {
      radicado: t.radicado, type: t.type, subject: t.subject, status: t.status, response: t.response,
      createdAt: t.createdAt, closedAt: t.closedAt, dueDate: sumarDiasHabiles(t.createdAt, PLAZO_PQR_DIAS[t.type]),
    };
  }

  @Get('legal/current')
  async legal(@Query(new ZodPipe(legalQuery)) q: z.output<typeof legalQuery>) {
    const doc = await this.prisma.legalDocumentVersion.findFirst({
      where: { type: q.type, publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: 'desc' },
      select: { type: true, version: true, title: true, content: true, publishedAt: true },
    });
    return doc;
  }
}
