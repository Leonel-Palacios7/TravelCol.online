import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { copToUsdCents, usdCentsToString } from '@travelcol/contracts';
import { env } from '../../config/env';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { humanCode } from '../../common/crypto';
import type { AuthUser } from '../../common/auth.decorators';
import { LodgingService } from '../businesses/lodging.service';
import { PaymentsService } from './payments.service';
import { PaypalClient, type PaypalOrder } from './paypal.client';
import type { WompiTransaction } from './wompi.client';

export type PaypalKind = 'experiencia' | 'hospedaje';

export interface PaypalCheckoutDto {
  orderId: string;
  approveUrl: string;
  reference: string;
  amountUsd: string;
  copPerUsd: number;
  totalCop: number;
}

/**
 * PayPal para turistas extranjeros (decisión del 8-dic-2026): solo reservas de experiencias y de
 * hospedaje, cobradas en USD con la tasa configurada. Los planes de negocios siguen con Wompi.
 *
 * Flujo: se crea la orden (servidor) → el viajero aprueba en PayPal → vuelve al sitio y el servidor
 * captura la orden → se verifica importe, moneda y referencia → se aplica con la MISMA lógica de
 * confirmación que Wompi (estado, cupos, correo, liquidación). El webhook firmado es respaldo si el
 * viajero cierra la ventana antes de volver.
 */
@Injectable()
export class PaypalService {
  private readonly logger = new Logger('PayPal');
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly client: PaypalClient,
    private readonly payments: PaymentsService,
    private readonly lodging: LodgingService,
  ) {}

  private assertConfigured() {
    if (!this.client.configured) throw new ServiceUnavailableException('PayPal no está configurado en este entorno (faltan PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET).');
  }

  async createOrder(user: Pick<AuthUser, 'id'>, kind: PaypalKind, bookingId: string): Promise<PaypalCheckoutDto> {
    this.assertConfigured();
    const e = env();
    const booking = kind === 'experiencia'
      ? await this.prisma.booking.findUnique({ where: { id: bookingId }, select: { id: true, code: true, userId: true, status: true, holdExpiresAt: true, totalCop: true, serviceTitle: true } })
      : await this.prisma.lodgingBooking.findUnique({ where: { id: bookingId }, select: { id: true, code: true, userId: true, status: true, holdExpiresAt: true, totalCop: true, businessName: true, roomName: true } });
    if (!booking || booking.userId !== user.id) throw new NotFoundException('Reserva no encontrada');
    if (booking.status !== 'PENDING_PAYMENT' || !booking.holdExpiresAt || booking.holdExpiresAt < new Date()) {
      throw new ConflictException('El tiempo para pagar esta reserva terminó. Vuelve a buscar disponibilidad.');
    }
    const rate = e.PAYPAL_COP_PER_USD;
    const cents = copToUsdCents(booking.totalCop, rate);
    const reference = `${booking.code}-PP${humanCode(5)}`;
    const description = 'serviceTitle' in booking ? `TravelCol ${booking.code} · ${booking.serviceTitle}` : `TravelCol ${booking.code} · ${booking.businessName} · ${booking.roomName}`;
    const volver = `${e.WEB_URL}/pagos/paypal?tipo=${kind}&reserva=${booking.id}`;

    let order: PaypalOrder;
    try {
      order = await this.client.createOrder({ reference, description, amountUsd: usdCentsToString(cents), returnUrl: volver, cancelUrl: `${volver}&cancelado=1` });
    } catch (err) {
      this.logger.warn(`No se pudo crear la orden ${reference}: ${(err as Error).message}`);
      throw new ServiceUnavailableException('PayPal no respondió. Intenta de nuevo o paga en pesos con Wompi.');
    }
    const approveUrl = order.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
    if (!approveUrl || !/^https:\/\/([a-z0-9-]+\.)*paypal\.com\//.test(approveUrl)) throw new ServiceUnavailableException('PayPal no devolvió el enlace de pago');

    const data = {
      reference, provider: 'PAYPAL', environment: e.PAYPAL_ENV, amountInCents: BigInt(cents), currency: 'USD',
      fxRateCopPerUsd: rate, providerTransactionId: order.id,
    } as const;
    if (kind === 'experiencia') await this.prisma.payment.create({ data: { ...data, bookingId: booking.id } });
    else await this.prisma.lodgingPayment.create({ data: { ...data, bookingId: booking.id } });
    await this.audit.log({ actorId: user.id, action: 'PAYPAL_ORDER_CREATED', entityType: kind === 'experiencia' ? 'Booking' : 'LodgingBooking', entityId: booking.id, metadata: { reference, orderId: order.id, cents, rate } });
    return { orderId: order.id, approveUrl, reference, amountUsd: usdCentsToString(cents), copPerUsd: rate, totalCop: booking.totalCop };
  }

  /** El viajero volvió de PayPal: el servidor captura y confirma. Seguro ante reintentos. */
  async capture(user: Pick<AuthUser, 'id'>, orderId: string) {
    this.assertConfigured();
    if (!/^[A-Z0-9]{5,40}$/.test(orderId)) throw new BadRequestException('Orden no válida');
    const found = await this.findAttempt(orderId);
    if (!found || found.userId !== user.id) throw new NotFoundException('Pago no encontrado');
    let order: PaypalOrder;
    try {
      order = await this.client.captureOrder(orderId, found.reference);
    } catch {
      // Ya capturada (o reintento): consultamos el estado real.
      order = await this.client.getOrder(orderId).catch(() => ({ id: orderId, status: 'UNKNOWN' }) as PaypalOrder);
    }
    const outcome = await this.apply(order, `PAYPAL_RETURN:${orderId}`);
    return { status: outcome.status, bookingId: found.bookingId, kind: found.kind };
  }

  /** Webhook de PayPal (respaldo). Solo se procesa con firma verificada por la API de PayPal. */
  async webhook(headers: Record<string, string | undefined>, event: unknown) {
    const ev = event as { event_type?: string; resource?: { supplementary_data?: { related_ids?: { order_id?: string } }; id?: string } };
    if (!(await this.client.verifyWebhook(headers, event))) return { status: 401, outcome: 'INVALID_SIGNATURE' };
    const orderId = ev.resource?.supplementary_data?.related_ids?.order_id ?? (ev.event_type?.startsWith('CHECKOUT.ORDER') ? ev.resource?.id : undefined);
    if (!orderId) return { status: 200, outcome: 'IGNORED_EVENT' };
    const order = await this.client.getOrder(orderId).catch(() => null);
    if (!order) return { status: 503, outcome: 'NOT_VERIFIABLE' };
    const r = await this.apply(order, `PAYPAL_WEBHOOK:${ev.event_type}`);
    return { status: 200, outcome: r.status };
  }

  private async findAttempt(orderId: string) {
    const p = await this.prisma.payment.findUnique({ where: { providerTransactionId: orderId }, select: { reference: true, bookingId: true, booking: { select: { userId: true } } } });
    if (p) return { kind: 'experiencia' as const, reference: p.reference, bookingId: p.bookingId, userId: p.booking.userId };
    const l = await this.prisma.lodgingPayment.findUnique({ where: { providerTransactionId: orderId }, select: { reference: true, bookingId: true, booking: { select: { userId: true } } } });
    if (l) return { kind: 'hospedaje' as const, reference: l.reference, bookingId: l.bookingId, userId: l.booking.userId };
    return null;
  }

  /**
   * Traduce la orden de PayPal (ya consultada al servidor de PayPal, no al navegador) a la forma que
   * usa la confirmación de pagos, y la aplica. Importe, moneda y referencia se validan allá.
   */
  private async apply(order: PaypalOrder, source: string): Promise<{ status: string }> {
    const unit = order.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    const reference = capture?.custom_id ?? unit?.custom_id ?? unit?.reference_id;
    if (!reference) return { status: order.status };
    const status = order.status === 'COMPLETED' && capture?.status === 'COMPLETED' ? 'APPROVED'
      : capture?.status === 'DECLINED' || capture?.status === 'FAILED' ? 'DECLINED'
      : capture?.status === 'REFUNDED' ? 'VOIDED'
      : capture?.status === 'PENDING' ? 'PENDING'
      : order.status === 'VOIDED' ? 'VOIDED' : null;
    if (!status) return { status: order.status };
    const money = capture?.amount ?? unit?.amount;
    if (!money) return { status: order.status };
    const cents = Math.round(Number(money.value) * 100);
    const t: WompiTransaction = {
      id: order.id, reference, status, amount_in_cents: cents, currency: money.currency_code,
      payment_method_type: 'PAYPAL', status_message: capture ? `Captura PayPal ${capture.id}` : null,
    };
    const r = await this.payments.applyTransaction(t, source);
    if (r.outcome === 'UNKNOWN_REFERENCE') {
      const lodging = await this.lodging.applyWompiTransaction(t);
      return { status: lodging?.outcome === 'PROCESSED' || lodging?.outcome === 'DUPLICATE' ? status : (lodging?.outcome ?? 'UNKNOWN') };
    }
    return { status: r.outcome === 'PROCESSED' || r.outcome === 'DUPLICATE' ? status : r.outcome };
  }
}
