import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { eventCreateSchema, eventSearchSchema, type EventStatus } from '@travelcol/contracts';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { uniqueSlug } from '../../common/slug';
import { pageArgs } from '../../common/pagination';
import { NotificationsService } from '../notifications/notifications.service';

type CreateInput = z.output<typeof eventCreateSchema>;
type SearchInput = z.output<typeof eventSearchSchema>;
/** Cuántos eventos pendientes puede tener a la vez una cuenta (evita abuso). */
const MAX_PENDIENTES = 10;

const publicSelect = {
  id: true, slug: true, title: true, description: true, category: true, venue: true, address: true, lat: true, lng: true,
  startsAt: true, endsAt: true, priceText: true, organizerName: true, organizerWhatsapp: true, organizerEmail: true,
  externalUrl: true, isDemo: true, destination: { select: { slug: true, name: true } },
  ticketService: { select: { slug: true, title: true, priceCop: true, status: true } },
} satisfies Prisma.EventSelect;

type EventRow = Prisma.EventGetPayload<{ select: typeof publicSelect }>;
/** Las entradas solo se muestran mientras la experiencia siga publicada. */
const toPublic = ({ ticketService, ...e }: EventRow, destacados: Set<string> = new Set()) => ({
  ...e,
  /** Pagó «Evento destacado» (extra a la carta) y sigue vigente. */
  featured: destacados.has(e.id),
  lat: e.lat === null ? null : Number(e.lat),
  lng: e.lng === null ? null : Number(e.lng),
  tickets: ticketService && ticketService.status === 'PUBLISHED' ? { slug: ticketService.slug, title: ticketService.title, priceCop: ticketService.priceCop } : null,
});

/** Un evento sigue vigente mientras no haya terminado (o, sin fin, durante el día en que empieza). */
const vigente = (now: Date): Prisma.EventWhereInput => ({
  OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: new Date(now.getTime() - 12 * 3_600_000) } }],
});

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async upcoming(q: SearchInput) {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      status: 'PUBLISHED',
      ...vigente(now),
      ...(q.destination ? { destination: { slug: q.destination } } : {}),
      ...(q.category ? { category: q.category } : {}),
    };
    const destacados = await this.destacados(now);
    const ids = [...destacados];
    // Los destacados van primero en la primera página; el resto se pagina sin repetirlos.
    const [primeros, items, total] = await Promise.all([
      q.page === 1 && ids.length ? this.prisma.event.findMany({ where: { ...where, id: { in: ids } }, select: publicSelect, orderBy: [{ startsAt: 'asc' }, { id: 'asc' }] }) : Promise.resolve([]),
      this.prisma.event.findMany({ where: ids.length ? { AND: [where, { id: { notIn: ids } }] } : where, select: publicSelect, orderBy: [{ startsAt: 'asc' }, { id: 'asc' }], ...pageArgs(q.page, q.pageSize) }),
      this.prisma.event.count({ where }),
    ]);
    return { items: [...primeros, ...items].map((e) => toPublic(e, destacados)), total, page: q.page, pageSize: q.pageSize };
  }

  /** Eventos con «Evento destacado» pagado y vigente. */
  private async destacados(now = new Date()) {
    const rows = await this.prisma.promoExtra.findMany({ where: { type: 'EVENTO_DESTACADO', status: 'PAID', startsAt: { lte: now }, endsAt: { gt: now } }, select: { eventId: true } });
    return new Set(rows.map((r) => r.eventId).filter((x): x is string => !!x));
  }

  async bySlug(slug: string) {
    const e = await this.prisma.event.findFirst({ where: { slug, status: 'PUBLISHED' }, select: publicSelect });
    if (!e) throw new NotFoundException('Evento no encontrado');
    return toPublic(e, await this.destacados());
  }

  async create(userId: string, input: CreateInput) {
    const destination = await this.prisma.destination.findFirst({ where: { slug: input.destination, isActive: true }, select: { id: true } });
    if (!destination) throw new BadRequestException({ message: 'Elige un municipio válido', errors: [{ path: 'destination', message: 'Elige un municipio válido' }] });
    const pendientes = await this.prisma.event.count({ where: { submittedById: userId, status: 'PENDING' } });
    if (pendientes >= MAX_PENDIENTES) throw new ConflictException(`Tienes ${pendientes} eventos en revisión. Espera a que los revisemos para enviar más.`);
    // Evento pago: las entradas se venden con una experiencia publicada del mismo proveedor, así el
    // cobro, la comisión, el reembolso y el pago al organizador siguen las reglas de las experiencias.
    let ticketServiceId: string | null = null;
    if (input.ticketService) {
      const svc = await this.prisma.tourismService.findFirst({
        where: { slug: input.ticketService, status: 'PUBLISHED', provider: { userId } },
        select: { id: true },
      });
      if (!svc) throw new BadRequestException({ message: 'Elige una experiencia publicada de tu cuenta de proveedor para vender las entradas', errors: [{ path: 'ticketService', message: 'Experiencia no válida' }] });
      ticketServiceId = svc.id;
    }
    const e = await this.prisma.event.create({
      data: {
        slug: uniqueSlug(input.title),
        title: input.title,
        description: input.description,
        category: input.category,
        destinationId: destination.id,
        venue: input.venue,
        address: input.address ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        startsAt: new Date(input.startsAt),
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        priceText: input.priceText ?? null,
        organizerName: input.organizerName,
        organizerWhatsapp: input.organizerWhatsapp,
        organizerEmail: input.organizerEmail ?? null,
        externalUrl: input.externalUrl ?? null,
        ticketServiceId,
        submittedById: userId,
      },
      select: { id: true, slug: true, status: true },
    });
    await this.audit.log({ actorId: userId, action: 'EVENT_SUBMITTED', entityType: 'Event', entityId: e.id });
    await this.notifications.notifyAdmins({ type: 'EVENT_SUBMITTED', title: 'Nuevo evento por revisar', body: input.title, link: '/admin/eventos' });
    return e;
  }

  mine(userId: string) {
    return this.prisma.event.findMany({
      where: { submittedById: userId },
      select: { id: true, slug: true, title: true, status: true, rejectReason: true, startsAt: true, endsAt: true, destination: { select: { name: true } } },
      orderBy: { startsAt: 'desc' },
      take: 100,
    });
  }

  /** El autor puede cancelar su evento (por ejemplo, si se suspende). */
  async cancelMine(userId: string, id: string) {
    const e = await this.prisma.event.findFirst({ where: { id, submittedById: userId }, select: { id: true, status: true } });
    if (!e) throw new NotFoundException('Evento no encontrado');
    if (e.status === 'CANCELLED' || e.status === 'REJECTED') throw new ConflictException('Este evento ya no está activo');
    await this.prisma.event.update({ where: { id }, data: { status: 'CANCELLED' } });
    await this.audit.log({ actorId: userId, action: 'EVENT_CANCELLED_BY_OWNER', entityType: 'Event', entityId: id });
    return { ok: true };
  }

  async adminList(status: EventStatus | undefined, page: number) {
    const where: Prisma.EventWhereInput = status ? { status } : {};
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        select: { ...publicSelect, status: true, rejectReason: true, createdAt: true, submittedBy: { select: { fullName: true, email: true } } },
        orderBy: [{ status: 'asc' }, { startsAt: 'asc' }],
        ...pageArgs(page, 30),
      }),
      this.prisma.event.count({ where }),
    ]);
    return { items: items.map((e) => ({ ...e, lat: e.lat === null ? null : Number(e.lat), lng: e.lng === null ? null : Number(e.lng) })), total, page, pageSize: 30 };
  }

  async review(adminId: string, id: string, decision: 'PUBLISHED' | 'REJECTED' | 'CANCELLED', reason?: string) {
    const e = await this.prisma.event.findUnique({ where: { id }, select: { id: true, title: true, slug: true, status: true, submittedById: true } });
    if (!e) throw new NotFoundException('Evento no encontrado');
    if (decision === 'PUBLISHED' && e.status === 'PUBLISHED') throw new ConflictException('El evento ya está publicado');
    await this.prisma.event.update({
      where: { id },
      data: { status: decision, rejectReason: decision === 'REJECTED' ? reason ?? null : null, reviewedById: adminId, reviewedAt: new Date() },
    });
    await this.audit.log({ actorId: adminId, action: `EVENT_${decision}`, entityType: 'Event', entityId: id, metadata: reason ? { reason } : undefined });
    const avisos: Record<typeof decision, { title: string; body: string; link: string }> = {
      PUBLISHED: { title: 'Tu evento ya está publicado', body: e.title, link: `/eventos/${e.slug}` },
      REJECTED: { title: 'Tu evento no fue aprobado', body: `${e.title}: ${reason ?? ''}`.slice(0, 300), link: '/cuenta/eventos' },
      CANCELLED: { title: 'Tu evento fue retirado', body: e.title, link: '/cuenta/eventos' },
    };
    await this.notifications.notify({ userId: e.submittedById, type: `EVENT_${decision}`, ...avisos[decision] });
    return { ok: true };
  }
}
