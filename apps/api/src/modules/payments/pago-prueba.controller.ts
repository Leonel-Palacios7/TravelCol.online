import { Body, Controller, ForbiddenException, HttpCode, NotFoundException, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { ZodPipe } from '../../common/zod';
import { env, simulatorActive } from '../../config/env';
import { eventChecksum, type WompiEvent } from '../../domain/wompi-signature';
import { PrismaService } from '../../common/prisma.service';
import { PaymentsService } from './payments.service';
import { rememberSimulated } from './wompi-simulator';

const body = z
  .object({
    reference: z.string().regex(/^[A-Za-z0-9-]{4,64}$/),
    status: z.enum(['APPROVED', 'DECLINED', 'ERROR']),
    method: z.enum(['CARD', 'NEQUI', 'PSE']),
  })
  .strict();

/**
 * SOLO DESARROLLO. Pasarela de prueba: resuelve un intento de pago como lo haría Wompi Sandbox y
 * envía el evento firmado por el mismo camino que el webhook real (mismas validaciones de
 * referencia, importe y estado). Responde 404 si el simulador no está activo.
 */
@ApiExcludeController()
@Controller('dev/pago-prueba')
export class PagoPruebaController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
  ) {}

  @Post()
  @HttpCode(200)
  async resolver(@CurrentUser() u: AuthUser, @Body(new ZodPipe(body)) b: z.infer<typeof body>) {
    if (!simulatorActive()) throw new NotFoundException();
    const intento = await this.buscar(b.reference);
    if (!intento) throw new NotFoundException('Pago no encontrado');
    if (intento.ownerId !== u.id) throw new ForbiddenException('Este pago no es tuyo');

    const tx = {
      id: `sim-${randomUUID().slice(0, 18)}`,
      reference: b.reference,
      status: b.status,
      amount_in_cents: Number(intento.amountInCents),
      currency: 'COP',
      payment_method_type: b.method,
      status_message: b.status === 'APPROVED' ? null : b.status === 'DECLINED' ? 'Transacción rechazada (prueba)' : 'Error en la transacción (prueba)',
    };
    rememberSimulated(tx);
    const event: WompiEvent = {
      event: 'transaction.updated',
      data: { transaction: tx },
      environment: 'test',
      signature: { properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'] },
      timestamp: Math.floor(Date.now() / 1000),
      sent_at: new Date().toISOString(),
    };
    const checksum = eventChecksum(event, env().WOMPI_EVENTS_SECRET)!;
    event.signature!.checksum = checksum;
    const r = await this.payments.handleWebhook(event, checksum);
    return { transactionId: tx.id, status: b.status, outcome: r.outcome };
  }

  private async buscar(reference: string): Promise<{ ownerId: string; amountInCents: bigint } | null> {
    const p = await this.prisma.payment.findUnique({ where: { reference }, select: { amountInCents: true, booking: { select: { userId: true } } } });
    if (p) return { ownerId: p.booking.userId, amountInCents: p.amountInCents };
    const l = await this.prisma.lodgingPayment.findUnique({ where: { reference }, select: { amountInCents: true, booking: { select: { userId: true } } } });
    if (l) return { ownerId: l.booking.userId, amountInCents: l.amountInCents };
    const i = await this.prisma.businessInvoicePayment.findUnique({ where: { reference }, select: { amountInCents: true, createdById: true } });
    if (i?.createdById) return { ownerId: i.createdById, amountInCents: i.amountInCents };
    return null;
  }
}
