import { mediaUrl } from '../catalog/catalog.mapper';
import { saleEmail } from '../notifications/email-templates';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { z } from 'zod';
import {
  activePromoPercent, addDays, checkInInstant, describeCancellationPolicy, discounted, promoEndInstant, type promoSetSchema, refundPercentFor, daysBetween, LODGING_HORIZON_DAYS, stayNights, toCents, todayInBogota, type CheckoutDto,
  type calendarQuerySchema, type calendarUpdateSchema, type lodgingBookingCreateSchema, type roomCreateSchema, type roomUpdateSchema,
} from '@travelcol/contracts';
import type { CancellationPolicy, Prisma } from '../../generated/prisma/client';
import { PrismaService, type Tx } from '../../common/prisma.service';
import { lodgingCommissionBps, lodgingSplit } from '../../common/commission';
import { AuditService } from '../../common/audit.service';
import { humanCode } from '../../common/crypto';
import { env } from '../../config/env';
import { NotificationsService } from '../notifications/notifications.service';
import { PayoutsService } from '../payouts/payouts.service';
import type { AuthUser } from '../../common/auth.decorators';
import { canTransitionPayment, mapWompiStatus } from '../../domain/payment-state';
import { integritySignature } from '../../domain/wompi-signature';
import type { WompiTransaction } from '../payments/wompi.client';

/** Un pago PSE o Nequi puede tardar: mientras haya un intento en curso reciente, no se libera el cupo. */
const PAYMENT_IN_FLIGHT_MS = 60 * 60_000;

const MAX_ROOM_TYPES = 30;

/** Fecha "AAAA-MM-DD" ↔ columna DATE (Prisma la representa como medianoche UTC). */
export const toDbDate = (d: string) => new Date(`${d}T00:00:00Z`);
export const fromDbDate = (d: Date) => d.toISOString().slice(0, 10);

const roomPublicSelect = {
  id: true, name: true, description: true, maxGuests: true, beds: true, units: true, basePriceCop: true, amenities: true,
  promoPercent: true, promoEndsAt: true,
  media: { orderBy: { sortOrder: 'asc' }, take: 8, select: { id: true, storageKey: true, alt: true, credit: true } },
} satisfies Prisma.LodgingRoomSelect;

type NightRow = { date: Date; priceCop: number | null; closed: boolean; reservedUnits: number };

type RoomPricing = { units: number; basePriceCop: number; promoPercent?: number | null; promoEndsAt?: Date | null };

/**
 * Precio y disponibilidad de una habitación para cada noche de la estadía. Si la habitación tiene
 * una oferta vigente, el % se aplica a cada noche (también a las de precio especial).
 */
export function quoteStay(room: RoomPricing, nights: string[], rows: NightRow[], now = new Date()) {
  const byDate = new Map(rows.map((r) => [fromDbDate(r.date), r]));
  const discountPercent = activePromoPercent({ promoPercent: room.promoPercent ?? null, promoEndsAt: room.promoEndsAt ?? null }, now);
  const detail = nights.map((date) => {
    const r = byDate.get(date);
    const available = r?.closed ? 0 : room.units - (r?.reservedUnits ?? 0);
    const listPriceCop = r?.priceCop ?? room.basePriceCop;
    return { date, priceCop: discounted(listPriceCop, discountPercent), listPriceCop, available: Math.max(0, available) };
  });
  const available = detail.length ? Math.min(...detail.map((d) => d.available)) : 0;
  const totalCop = detail.reduce((s, d) => s + d.priceCop, 0);
  const listTotalCop = detail.reduce((s, d) => s + d.listPriceCop, 0);
  return { nights: detail, available, totalCop, listTotalCop, discountPercent };
}

/** Oferta pública de una habitación (solo si está vigente). */
export function roomPromo(room: { promoPercent: number | null; promoEndsAt: Date | null; basePriceCop: number }, now = new Date()) {
  const percent = activePromoPercent(room, now);
  return percent ? { percent, endsAt: room.promoEndsAt!.toISOString(), priceFromCop: discounted(room.basePriceCop, percent) } : null;
}

/** Hospedaje: habitaciones, calendario por noche y reservas de hoteles del directorio. */
@Injectable()
export class LodgingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  // ------------------------------------------------------------------ Dueño
  private async ownedLodging(userId: string, businessId: string) {
    const b = await this.prisma.business.findUnique({ where: { id: businessId }, include: { category: { select: { supportsLodging: true } } } });
    if (!b || b.ownerId !== userId) throw new NotFoundException('Negocio no encontrado');
    if (!b.category.supportsLodging) throw new ConflictException('Solo los hoteles y hospedajes pueden publicar habitaciones');
    return b;
  }

  private async ownedRoom(userId: string, businessId: string, roomId: string) {
    await this.ownedLodging(userId, businessId);
    const room = await this.prisma.lodgingRoom.findFirst({ where: { id: roomId, businessId } });
    if (!room) throw new NotFoundException('Habitación no encontrada');
    return room;
  }

  async ownerRooms(userId: string, businessId: string) {
    await this.ownedLodging(userId, businessId);
    return this.prisma.lodgingRoom.findMany({ where: { businessId }, orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }] });
  }

  async createRoom(userId: string, businessId: string, input: z.output<typeof roomCreateSchema>) {
    await this.ownedLodging(userId, businessId);
    const count = await this.prisma.lodgingRoom.count({ where: { businessId } });
    if (count >= MAX_ROOM_TYPES) throw new ConflictException(`Máximo ${MAX_ROOM_TYPES} tipos de habitación`);
    const room = await this.prisma.lodgingRoom.create({ data: { ...input, businessId, sortOrder: count } });
    await this.audit.log({ actorId: userId, action: 'LODGING_ROOM_CREATED', entityType: 'LodgingRoom', entityId: room.id, metadata: { businessId } });
    return room;
  }

  async updateRoom(userId: string, businessId: string, roomId: string, input: z.output<typeof roomUpdateSchema>) {
    await this.ownedRoom(userId, businessId, roomId);
    const room = await this.prisma.lodgingRoom.update({ where: { id: roomId }, data: input });
    await this.audit.log({ actorId: userId, action: 'LODGING_ROOM_UPDATED', entityType: 'LodgingRoom', entityId: roomId, metadata: { fields: Object.keys(input) } });
    return room;
  }

  /** Oferta de la habitación: aplica a nuevas reservas; las ya hechas conservan su precio. */
  async setRoomPromo(userId: string, businessId: string, roomId: string, input: z.output<typeof promoSetSchema> | null) {
    await this.ownedRoom(userId, businessId, roomId);
    const data = input ? { promoPercent: input.percent, promoEndsAt: promoEndInstant(input.endsOn) } : { promoPercent: null, promoEndsAt: null };
    const room = await this.prisma.lodgingRoom.update({ where: { id: roomId }, data });
    await this.audit.log({ actorId: userId, action: input ? 'LODGING_PROMO_SET' : 'LODGING_PROMO_CLEARED', entityType: 'LodgingRoom', entityId: roomId, metadata: input ? { percent: input.percent, endsOn: input.endsOn } : {} });
    return room;
  }

  async calendar(userId: string, businessId: string, roomId: string, q: z.output<typeof calendarQuerySchema>) {
    const room = await this.ownedRoom(userId, businessId, roomId);
    const rows = await this.prisma.lodgingNight.findMany({ where: { roomId, date: { gte: toDbDate(q.from), lte: toDbDate(q.to) } } });
    const byDate = new Map(rows.map((r) => [fromDbDate(r.date), r]));
    const days = Array.from({ length: daysBetween(q.from, q.to) + 1 }, (_, i) => addDays(q.from, i));
    return {
      room: { id: room.id, name: room.name, units: room.units, basePriceCop: room.basePriceCop },
      days: days.map((date) => {
        const r = byDate.get(date);
        return { date, priceCop: r?.priceCop ?? null, closed: r?.closed ?? false, reserved: r?.reservedUnits ?? 0 };
      }),
    };
  }

  async updateCalendar(userId: string, businessId: string, roomId: string, input: z.output<typeof calendarUpdateSchema>) {
    await this.ownedRoom(userId, businessId, roomId);
    const today = todayInBogota();
    if (daysBetween(today, input.from) < 0) throw new BadRequestException('No puedes cambiar noches pasadas');
    if (daysBetween(today, input.to) > LODGING_HORIZON_DAYS) throw new BadRequestException('Solo puedes ajustar hasta un año adelante');
    const days = Array.from({ length: daysBetween(input.from, input.to) + 1 }, (_, i) => toDbDate(addDays(input.from, i)));
    const data: Prisma.LodgingNightUpdateManyMutationInput = {};
    if (input.priceCop !== undefined) data.priceCop = input.priceCop;
    if (input.closed !== undefined) data.closed = input.closed;
    await this.prisma.$transaction(async (tx) => {
      await tx.lodgingNight.createMany({ data: days.map((date) => ({ roomId, date })), skipDuplicates: true });
      await tx.lodgingNight.updateMany({ where: { roomId, date: { gte: days[0], lte: days[days.length - 1] } }, data });
    });
    return { ok: true, days: days.length };
  }

  async ownerBookings(userId: string, businessId: string) {
    await this.ownedLodging(userId, businessId);
    const rows = await this.prisma.lodgingBooking.findMany({
      where: { businessId, status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] } },
      orderBy: { checkIn: 'desc' },
      take: 200,
      include: { user: { select: { fullName: true } } },
    });
    return rows.map((r) => ({ ...toBookingDto(r), payout: { status: r.payoutStatus, payoutCop: r.payoutCop, reference: r.payoutReference, paidAt: r.payoutPaidAt?.toISOString() ?? null } }));
  }

  // ------------------------------------------------------------------ Público
  /** Habitaciones activas de un hotel publicado; con fechas, cotiza y calcula disponibilidad. */
  async publicRooms(slug: string, stay?: { checkIn: string; checkOut: string; guests: number }) {
    // Sin RNT no se publica ni se vende hospedaje (Ley 2068 de 2020, art. 38).
    const b = await this.prisma.business.findFirst({ where: { slug, status: 'ACTIVE', rntNumber: { not: null }, rntVerifiedAt: { not: null }, category: { supportsLodging: true } }, select: { id: true, lodgingCancellationPolicy: true } });
    if (!b) throw new NotFoundException('Hospedaje no encontrado o no disponible');
    const rooms = await this.prisma.lodgingRoom.findMany({ where: { businessId: b.id, isActive: true }, orderBy: { sortOrder: 'asc' }, select: roomPublicSelect });
    const cancellation = { policy: b.lodgingCancellationPolicy, description: describeCancellationPolicy(b.lodgingCancellationPolicy) };
    const pub = (r: (typeof rooms)[number]) => {
      const { promoPercent: _p, promoEndsAt: _e, media, ...rest } = r;
      return { ...rest, photos: media.map((m) => ({ id: m.id, url: mediaUrl(m.storageKey), alt: m.alt, credit: m.credit })), promo: roomPromo(r) };
    };
    if (!stay) return { cancellation, rooms: rooms.map((r) => ({ ...pub(r), quote: null })) };
    this.assertBookableDates(stay.checkIn, stay.checkOut);
    const nights = stayNights(stay.checkIn, stay.checkOut);
    const rows = await this.prisma.lodgingNight.findMany({
      where: { roomId: { in: rooms.map((r) => r.id) }, date: { gte: toDbDate(nights[0]!), lte: toDbDate(nights[nights.length - 1]!) } },
    });
    return {
      cancellation,
      stay: { ...stay, nights: nights.length },
      rooms: rooms.map((r) => {
        const q = quoteStay(r, nights, rows.filter((n) => n.roomId === r.id));
        return { ...pub(r), quote: { ...q, fitsGuests: stay.guests <= r.maxGuests, bookable: q.available > 0 && stay.guests <= r.maxGuests } };
      }),
    };
  }

  private assertBookableDates(checkIn: string, checkOut: string) {
    const today = todayInBogota();
    if (daysBetween(today, checkIn) < 0) throw new BadRequestException('La fecha de entrada ya pasó');
    if (daysBetween(today, checkOut) > LODGING_HORIZON_DAYS) throw new BadRequestException('Solo se puede reservar hasta un año adelante');
  }

  // ------------------------------------------------------------------ Reservas
  /**
   * Aparta la habitación mientras el visitante paga (BOOKING_HOLD_MINUTES). Concurrencia: bloquea la
   * habitación (FOR UPDATE) y suma una unidad reservada por noche solo si queda cupo y no está cerrada;
   * si alguna noche falla, la transacción entera se revierte.
   */
  async createBooking(user: Pick<AuthUser, 'id' | 'emailVerified'>, input: z.output<typeof lodgingBookingCreateSchema>) {
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo para reservar');
    this.assertBookableDates(input.checkIn, input.checkOut);
    const nights = stayNights(input.checkIn, input.checkOut);
    const booking = await this.prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM lodging_rooms WHERE id = ${input.roomId}::uuid AND is_active FOR UPDATE`;
      if (!locked) throw new NotFoundException('Habitación no disponible');
      const room = await tx.lodgingRoom.findUniqueOrThrow({
        where: { id: input.roomId },
        include: { business: { select: { id: true, name: true, status: true, ownerId: true, rntNumber: true, rntVerifiedAt: true, lodgingCancellationPolicy: true, category: { select: { supportsLodging: true } } } } },
      });
      if (room.business.status !== 'ACTIVE' || !room.business.category.supportsLodging || !room.business.rntNumber) throw new NotFoundException('Hospedaje no disponible');
      if (!room.business.rntVerifiedAt) throw new ConflictException('Este hospedaje aún no tiene su RNT verificado y no puede recibir reservas (Ley 2068 de 2020, art. 38).');
      // El dueño SÍ puede reservar en su hotel (Leonel, 9-dic-2026); no puede reseñarse ni ganar el sello.
      if (input.guests > room.maxGuests) throw new BadRequestException(`Esta habitación admite hasta ${room.maxGuests} huéspedes`);

      const dates = nights.map(toDbDate);
      await tx.lodgingNight.createMany({ data: dates.map((date) => ({ roomId: room.id, date })), skipDuplicates: true });
      for (const date of dates) {
        const r = await tx.lodgingNight.updateMany({
          where: { roomId: room.id, date, closed: false, reservedUnits: { lt: room.units } },
          data: { reservedUnits: { increment: 1 } },
        });
        if (r.count !== 1) throw new ConflictException(`No hay disponibilidad la noche del ${fromDbDate(date)}`);
      }
      const rows = await tx.lodgingNight.findMany({ where: { roomId: room.id, date: { in: dates } } });
      const q = quoteStay(room, nights, rows.map((r) => ({ ...r, reservedUnits: 0 })));
      const created = await tx.lodgingBooking.create({
        data: {
          code: `HS-${humanCode(8)}`,
          userId: user.id, businessId: room.businessId, roomId: room.id,
          checkIn: toDbDate(input.checkIn), checkOut: toDbDate(input.checkOut), nights: nights.length, guests: input.guests,
          roomName: room.name, businessName: room.business.name,
          nightlyPrices: q.nights.map(({ date, priceCop }) => ({ date, priceCop })), totalCop: q.totalCop,
          discountPercent: q.discountPercent || null,
          contactPhone: input.contactPhone, notes: input.notes,
          cancellationPolicy: room.business.lodgingCancellationPolicy,
          // 0 % si el hotel tiene plan pago (Destacado o Premium); si no, 8 %. Se cobra al liquidar, no al huésped.
          commissionBps: await lodgingCommissionBps(tx, room.businessId),
          holdExpiresAt: new Date(Date.now() + env().BOOKING_HOLD_MINUTES * 60_000),
        },
      });
      await this.audit.log({ actorId: user.id, action: 'LODGING_BOOKING_CREATED', entityType: 'LodgingBooking', entityId: created.id, metadata: { roomId: room.id, nights: nights.length, totalCop: q.totalCop } }, tx);
      return created;
    });
    return toBookingDto(booking);
  }

  async myBookings(userId: string) {
    const rows = await this.prisma.lodgingBooking.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100, include: { business: { select: { slug: true } } } });
    const now = new Date();
    return rows.map((r) => ({
      ...toBookingDto(r),
      businessSlug: r.business.slug,
      // Lo que se devolvería si cancela ahora (solo reservas pagadas que aún no empiezan).
      cancelQuote: r.status === 'CONFIRMED' && r.payoutStatus !== 'PAID' && !cancellationQuote(r, now).started
        ? (({ refundPercent, refundCop }) => ({ refundPercent, refundCop }))(cancellationQuote(r, now))
        : null,
    }));
  }

  /**
   * Cancelación por el huésped.
   * - Sin pagar: libera el cupo.
   * - Pagada: aplica la política que tenía el hotel al reservar (Flexible, Moderada o Estricta) contando
   *   las horas hasta la llegada (15:00, hora de Colombia). Libera el cupo, deja el reembolso por ejecutar
   *   en Wompi y el resto queda como liquidación al hotel.
   */
  async cancelMine(userId: string, id: string, reason?: string, now = new Date()) {
    const b = await this.prisma.lodgingBooking.findUnique({ where: { id }, include: { business: { select: { ownerId: true } } } });
    if (!b || b.userId !== userId) throw new NotFoundException('Reserva no encontrada');
    if (b.status === 'PENDING_PAYMENT') {
      await this.prisma.$transaction(async (tx) => {
        const ok = await tx.lodgingBooking.updateMany({ where: { id, status: 'PENDING_PAYMENT' }, data: { status: 'CANCELLED', cancelledAt: now, cancelReason: reason || 'Cancelada por el huésped', holdExpiresAt: null } });
        if (ok.count === 1) await this.release(tx, b);
      });
      return { ok: true, refundCop: 0, refundPercent: 0 };
    }
    if (b.status !== 'CONFIRMED') throw new ConflictException('Esta reserva ya no se puede cancelar');
    if (b.payoutStatus === 'PAID') throw new ConflictException('Esta reserva ya se liquidó al hotel. Escríbenos desde Contacto para revisarla.');
    const q = cancellationQuote(b, now);
    if (q.started) throw new ConflictException('La estadía ya empezó; habla directamente con el hotel.');
    await this.prisma.$transaction(async (tx) => {
      // Si la transferencia al hotel aún no salió, se retira y el trabajo la recrea por lo que no se devuelve.
      await PayoutsService.releaseLodgingPayout(tx, id);
      const ok = await tx.lodgingBooking.updateMany({
        where: { id, status: 'CONFIRMED', payoutStatus: { not: 'PAID' } },
        data: {
          status: 'CANCELLED', cancelledAt: now, cancelReason: reason || 'Cancelada por el huésped',
          refundPercent: q.refundPercent, refundCop: q.refundCop, refundStatus: q.refundCop > 0 ? 'REQUESTED' : null,
          // Lo que no se devuelve sigue siendo del hotel.
          payoutStatus: b.totalCop - q.refundCop > 0 ? 'PENDING' : 'NOT_DUE',
        },
      });
      if (ok.count !== 1) throw new ConflictException('La reserva cambió mientras cancelabas. Vuelve a intentarlo.');
      await this.release(tx, b);
      await this.audit.log({ actorId: userId, action: 'LODGING_BOOKING_CANCELLED', entityType: 'LodgingBooking', entityId: id, metadata: { policy: b.cancellationPolicy, hoursBefore: Math.floor(q.hoursBefore), refundPercent: q.refundPercent, refundCop: q.refundCop } }, tx);
      await this.notifications.notify({ userId: b.business.ownerId, type: 'LODGING_CANCELLED', title: 'Un huésped canceló su reserva', body: `${b.code} · ${fromDbDate(b.checkIn)} a ${fromDbDate(b.checkOut)}. Las noches volvieron a quedar libres.`, link: `/cuenta/negocios/${b.businessId}/hospedaje` }, tx);
      if (q.refundCop > 0) await this.notifications.notifyAdmins({ type: 'LODGING_REFUND', title: 'Reembolso de hospedaje por hacer', body: `${b.code}: devolver $${q.refundCop.toLocaleString('es-CO')} (${q.refundPercent} %) en Wompi`, link: '/admin/hospedaje?refund=REQUESTED' }, tx);
    });
    return { ok: true, refundCop: q.refundCop, refundPercent: q.refundPercent };
  }

  /** El dueño elige la política de cancelación; aplica a las reservas nuevas. */
  async setPolicy(userId: string, businessId: string, policy: CancellationPolicy) {
    const b = await this.prisma.business.findFirst({ where: { id: businessId, ownerId: userId, category: { supportsLodging: true } }, select: { id: true } });
    if (!b) throw new NotFoundException('Hospedaje no encontrado');
    await this.prisma.business.update({ where: { id: businessId }, data: { lodgingCancellationPolicy: policy } });
    await this.audit.log({ actorId: userId, action: 'LODGING_POLICY_CHANGED', entityType: 'Business', entityId: businessId, metadata: { policy } });
    return { policy, description: describeCancellationPolicy(policy) };
  }

  async ownerPolicy(userId: string, businessId: string) {
    const b = await this.prisma.business.findFirst({ where: { id: businessId, ownerId: userId }, select: { lodgingCancellationPolicy: true } });
    if (!b) throw new NotFoundException('Hospedaje no encontrado');
    return { policy: b.lodgingCancellationPolicy, description: describeCancellationPolicy(b.lodgingCancellationPolicy) };
  }

  /** Registra que el reembolso ya se hizo en Wompi (referencia de la devolución). */
  async registerRefund(actorId: string, id: string, reference: string) {
    return this.prisma.$transaction(async (tx) => {
      const ok = await tx.lodgingBooking.updateMany({ where: { id, refundStatus: 'REQUESTED' }, data: { refundStatus: 'EXECUTED', refundReference: reference, refundedAt: new Date() } });
      if (ok.count !== 1) throw new ConflictException('Esta reserva no tiene un reembolso pendiente');
      const b = await tx.lodgingBooking.findUniqueOrThrow({ where: { id } });
      await this.audit.log({ actorId, action: 'LODGING_REFUND_EXECUTED', entityType: 'LodgingBooking', entityId: id, metadata: { refundCop: b.refundCop, reference } }, tx);
      await this.notifications.notify({ userId: b.userId, type: 'LODGING_REFUND', title: 'Te devolvimos el dinero de tu reserva', body: `${b.code}: $${(b.refundCop ?? 0).toLocaleString('es-CO')}. Según tu medio de pago, puede tardar unos días en verse.`, link: '/cuenta/hospedajes' }, tx);
      return { ok: true };
    });
  }

  /** Libera el cupo de las reservas sin pagar cuyo apartado venció. */
  async expireHolds(now = new Date()) {
    const due = await this.prisma.lodgingBooking.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        holdExpiresAt: { lt: now },
        payments: { none: { status: 'PENDING', createdAt: { gt: new Date(now.getTime() - PAYMENT_IN_FLIGHT_MS) } } },
      },
      take: 500,
    });
    let n = 0;
    for (const b of due) {
      await this.prisma.$transaction(async (tx) => {
        const ok = await tx.lodgingBooking.updateMany({ where: { id: b.id, status: 'PENDING_PAYMENT' }, data: { status: 'EXPIRED', holdExpiresAt: null } });
        if (ok.count === 1) {
          await this.release(tx, b);
          n++;
        }
      });
    }
    return n;
  }


  // ------------------------------------------------------------------ Pago con Wompi
  /** Prepara el Web Checkout de Wompi. La reserva solo se confirma con el webhook firmado. */
  async checkout(user: Pick<AuthUser, 'id' | 'email' | 'fullName'>, bookingId: string): Promise<CheckoutDto> {
    const e = env();
    if (!(e.WOMPI_PUBLIC_KEY && e.WOMPI_INTEGRITY_SECRET && e.WOMPI_EVENTS_SECRET)) {
      throw new ServiceUnavailableException('Los pagos no están configurados en este entorno (faltan llaves de Wompi).');
    }
    const b = await this.prisma.lodgingBooking.findUnique({ where: { id: bookingId } });
    if (!b || b.userId !== user.id) throw new NotFoundException('Reserva no encontrada');
    if (b.status !== 'PENDING_PAYMENT' || !b.holdExpiresAt || b.holdExpiresAt < new Date()) {
      throw new ConflictException('El tiempo para pagar esta reserva terminó. Vuelve a buscar disponibilidad.');
    }
    const amountInCents = toCents(b.totalCop);
    const reference = `${b.code}-${humanCode(6)}`;
    const attempt = await this.prisma.lodgingPayment.create({
      data: { bookingId: b.id, reference, environment: e.WOMPI_ENV, amountInCents: BigInt(amountInCents), currency: 'COP' },
    });
    await this.audit.log({ actorId: user.id, action: 'LODGING_CHECKOUT_STARTED', entityType: 'LodgingBooking', entityId: b.id, metadata: { reference, amountInCents } });
    return {
      paymentId: attempt.id,
      reference,
      checkoutUrl: e.WOMPI_CHECKOUT_URL,
      params: {
        'public-key': e.WOMPI_PUBLIC_KEY,
        currency: 'COP',
        'amount-in-cents': String(amountInCents),
        reference,
        'signature:integrity': integritySignature(reference, amountInCents, 'COP', e.WOMPI_INTEGRITY_SECRET),
        'redirect-url': `${e.WEB_URL}/cuenta/hospedajes?reserva=${b.id}`,
        'customer-data:email': user.email,
        'customer-data:full-name': user.fullName,
      },
    };
  }

  /**
   * Aplica una transacción de Wompi YA VERIFICADA. Devuelve null si la referencia no es de hospedaje.
   * Aprobada: confirma la reserva y deja la liquidación al hotel pendiente (sin comisión).
   */
  async applyWompiTransaction(t: WompiTransaction): Promise<{ outcome: 'PROCESSED' | 'DUPLICATE' | 'MISMATCH' | 'STALE' } | null> {
    const attempt = await this.prisma.lodgingPayment.findUnique({ where: { reference: t.reference } });
    if (!attempt) return null;
    const amountOk = BigInt(t.amount_in_cents) === attempt.amountInCents && t.currency === attempt.currency;
    const txIdOk = !attempt.providerTransactionId || attempt.providerTransactionId === t.id;
    if (!amountOk || !txIdOk) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Discrepancia en pago de hospedaje', body: `${attempt.reference}: importe, moneda o transacción no coinciden`, link: '/admin/hospedaje' });
      return { outcome: 'MISMATCH' };
    }
    const next = mapWompiStatus(t.status);
    if (!next) return { outcome: 'MISMATCH' };
    if (next === attempt.status) return { outcome: 'DUPLICATE' };
    if (!canTransitionPayment(attempt.status, next)) return { outcome: 'STALE' };

    let lapsed = false;
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.lodgingPayment.updateMany({
        where: { id: attempt.id, status: attempt.status },
        data: {
          status: next, providerTransactionId: t.id, lastEventAt: new Date(),
          paymentMethodType: t.payment_method_type?.slice(0, 40) ?? null,
          statusMessage: t.status_message?.slice(0, 300) ?? null,
          approvedAt: next === 'APPROVED' ? new Date() : undefined,
        },
      });
      if (updated.count !== 1 || next !== 'APPROVED') return;
      const ok = await tx.lodgingBooking.updateMany({
        where: { id: attempt.bookingId, status: 'PENDING_PAYMENT' },
        data: { status: 'CONFIRMED', confirmedAt: new Date(), holdExpiresAt: null, payoutStatus: 'PENDING' },
      });
      if (ok.count !== 1) {
        lapsed = true;
        return;
      }
      const b = await tx.lodgingBooking.findUniqueOrThrow({
        where: { id: attempt.bookingId },
        include: {
          business: { select: { ownerId: true, slug: true, address: true, phone: true, rntNumber: true, destination: { select: { name: true } } } },
          user: { select: { email: true, fullName: true } },
        },
      });
      const fechas = `${fromDbDate(b.checkIn)} a ${fromDbDate(b.checkOut)}`;
      const mail = saleEmail({
        kind: 'LODGING', code: b.code, customerName: b.user.fullName, paidAt: new Date().toISOString(),
        paymentMethod: attempt.provider === 'PAYPAL' ? 'PAYPAL' : (t.payment_method_type ?? 'WOMPI'), paymentReference: t.id,
        totalCop: b.totalCop, chargedAmount: attempt.currency === 'USD' ? { currency: 'USD', amount: Number(attempt.amountInCents) / 100 } : null,
        businessName: b.businessName, roomName: b.roomName, checkIn: fromDbDate(b.checkIn), checkOut: fromDbDate(b.checkOut),
        nights: b.nights, guests: b.guests, nightlyPrices: Array.isArray(b.nightlyPrices) ? (b.nightlyPrices as Array<{ date: string; priceCop: number }>) : [],
        discountPercent: b.discountPercent, address: b.business.address, municipality: b.business.destination.name, businessPhone: b.business.phone,
        rntNumber: b.business.rntNumber, policyText: describeCancellationPolicy(b.cancellationPolicy), policyTextEn: describeCancellationPolicy(b.cancellationPolicy, 'en'), link: '/cuenta/hospedajes',
      });
      await this.notifications.queueEmail(b.user.email, mail.template, mail.subject, mail.payload, tx);
      await this.notifications.notify({ userId: b.userId, type: 'LODGING_CONFIRMED', title: 'Reserva de hospedaje confirmada', body: `${b.businessName} · ${b.roomName} · ${fechas} (${b.code})`, link: '/cuenta/hospedajes' }, tx);
      await this.notifications.notify({ userId: b.business.ownerId, type: 'LODGING_BOOKED', title: 'Nueva reserva pagada', body: `${b.roomName} · ${fechas} · ${b.guests} huésped(es) (${b.code})`, link: `/cuenta/negocios/${b.businessId}/hospedaje` }, tx);
      await this.audit.log({ actorId: null, action: 'LODGING_BOOKING_CONFIRMED', entityType: 'LodgingBooking', entityId: b.id, metadata: { reference: attempt.reference, transactionId: t.id } }, tx);
    });
    if (lapsed) {
      // La reserva ya había vencido o se canceló: el cupo pudo tomarlo otra persona. Se reembolsa en Wompi.
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Pago de hospedaje tras vencer el apartado', body: `${attempt.reference}: la reserva ya no estaba pendiente. Revisa disponibilidad o reembolsa en Wompi.`, link: '/admin/hospedaje' });
    }
    return { outcome: 'PROCESSED' };
  }

  // ------------------------------------------------------------------ Administración
  async adminBookings(payout?: 'PENDING' | 'PAID', refund?: 'REQUESTED' | 'EXECUTED') {
    const rows = await this.prisma.lodgingBooking.findMany({
      where: refund ? { refundStatus: refund } : payout ? { payoutStatus: payout } : { status: { in: ['CONFIRMED', 'COMPLETED', 'CANCELLED'] }, payoutStatus: { not: 'NOT_DUE' } },
      orderBy: [{ checkIn: 'asc' }],
      take: 300,
      include: { business: { select: { name: true, slug: true, phone: true } }, payments: { where: { status: 'APPROVED' }, select: { reference: true, providerTransactionId: true, paymentMethodType: true } } },
    });
    return rows.map((r) => ({
      ...toBookingDto(r),
      business: r.business,
      payout: { status: r.payoutStatus, feeCop: r.payoutFeeCop, commissionBps: r.commissionBps, commissionCop: r.payoutStatus === 'PAID' ? r.commissionCop : lodgingSplit(r).commissionCop, payoutCop: r.payoutCop, reference: r.payoutReference, paidAt: r.payoutPaidAt?.toISOString() ?? null },
      payment: r.payments[0] ?? null,
    }));
  }

  /** Registra la transferencia al hotel: lo retenido menos la comisión (si aplica) y el costo real que cobró Wompi. */
  async registerPayout(actorId: string, id: string, input: { feeCop: number; reference: string }) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.lodgingBooking.findUnique({ where: { id } });
      if (!b) throw new NotFoundException('Reserva no encontrada');
      // Si el huésped canceló, al hotel le corresponde lo que no se devolvió, menos la comisión si no tiene plan pago.
      const { commissionCop, afterCommission } = lodgingSplit(b);
      if (input.feeCop > afterCommission) throw new BadRequestException('El costo de Wompi no puede superar lo que corresponde al hotel');
      const payoutCop = afterCommission - input.feeCop;
      await PayoutsService.releaseLodgingPayout(tx, id);
      const ok = await tx.lodgingBooking.updateMany({
        where: { id, payoutStatus: 'PENDING', status: { in: ['CONFIRMED', 'COMPLETED', 'CANCELLED'] } },
        data: { payoutStatus: 'PAID', payoutFeeCop: input.feeCop, payoutCop, commissionCop, payoutReference: input.reference, payoutPaidAt: new Date(), payoutById: actorId },
      });
      if (ok.count !== 1) throw new ConflictException('Esta reserva no tiene una liquidación pendiente');
      await this.audit.log({ actorId, action: 'LODGING_PAYOUT_REGISTERED', entityType: 'LodgingBooking', entityId: id, metadata: { feeCop: input.feeCop, commissionCop, payoutCop, reference: input.reference } }, tx);
      const owner = await tx.business.findUniqueOrThrow({ where: { id: b.businessId }, select: { ownerId: true } });
      await this.notifications.notify({ userId: owner.ownerId, type: 'LODGING_PAYOUT', title: 'Te transferimos una reserva', body: `${b.code}: $${payoutCop.toLocaleString('es-CO')} (ref. ${input.reference})`, link: `/cuenta/negocios/${b.businessId}/hospedaje` }, tx);
      return { ok: true, payoutCop };
    });
  }

  /** Marca como completadas las reservas confirmadas cuya salida ya pasó. */
  async completePast() {
    const r = await this.prisma.lodgingBooking.updateMany({ where: { status: 'CONFIRMED', checkOut: { lte: toDbDate(todayInBogota()) } }, data: { status: 'COMPLETED' } });
    return r.count;
  }

  private async release(tx: Tx, b: { roomId: string; checkIn: Date; checkOut: Date }) {
    await tx.lodgingNight.updateMany({
      where: { roomId: b.roomId, date: { gte: b.checkIn, lt: b.checkOut }, reservedUnits: { gt: 0 } },
      data: { reservedUnits: { decrement: 1 } },
    });
  }
}

function toBookingDto(b: Prisma.LodgingBookingGetPayload<object> & { user?: { fullName: string } }) {
  return {
    id: b.id, code: b.code, status: b.status, roomId: b.roomId, roomName: b.roomName, businessName: b.businessName,
    checkIn: fromDbDate(b.checkIn), checkOut: fromDbDate(b.checkOut), nights: b.nights, guests: b.guests,
    nightlyPrices: b.nightlyPrices as Array<{ date: string; priceCop: number }>, totalCop: b.totalCop, discountPercent: b.discountPercent,
    contactPhone: b.contactPhone, notes: b.notes,
    holdExpiresAt: b.holdExpiresAt?.toISOString() ?? null, confirmedAt: b.confirmedAt?.toISOString() ?? null,
    cancelledAt: b.cancelledAt?.toISOString() ?? null, createdAt: b.createdAt.toISOString(),
    cancellationPolicy: b.cancellationPolicy,
    refund: b.refundCop != null ? { percent: b.refundPercent, cop: b.refundCop, status: b.refundStatus, reference: b.refundReference, refundedAt: b.refundedAt?.toISOString() ?? null } : null,
    // El hotel ve nombre y celular de contacto; nunca el correo del huésped.
    ...(b.user ? { guest: { fullName: b.user.fullName } } : {}),
  };
}

/** Reembolso según la política copiada en la reserva y las horas que faltan para la llegada. */
export function cancellationQuote(b: { checkIn: Date; totalCop: number; cancellationPolicy: CancellationPolicy }, now = new Date()) {
  const hoursBefore = (checkInInstant(fromDbDate(b.checkIn)).getTime() - now.getTime()) / 3_600_000;
  const refundPercent = hoursBefore < 0 ? 0 : refundPercentFor(b.cancellationPolicy, hoursBefore);
  return { hoursBefore, started: hoursBefore < 0, refundPercent, refundCop: Math.round((b.totalCop * refundPercent) / 100) };
}
