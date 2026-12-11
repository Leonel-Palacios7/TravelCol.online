<<<<<<< HEAD
import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import {
  addDays, esSemanaDeTemporada, esVitrina, EXTRA_LABELS, EXTRA_PRECIOS_DEFAULT, extraConfigSchema, extraPrecio, semanasDeTemporada, toCents, todayInBogota,
  VITRINA_CUPOS_DEFAULT, type CheckoutDto, type ExtraConfig, type extraCreateSchema, type extraPaySchema, type ExtraStatus, type VitrinaType,
} from '@travelcol/contracts';
import type { Prisma } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { canTransitionPayment, mapWompiStatus } from '../../domain/payment-state';
import { integritySignature } from '../../domain/wompi-signature';
import { humanCode } from '../../common/crypto';
import type { WompiTransaction } from '../payments/wompi.client';
=======
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import { EXTRA_LABELS, extraPrecio, todayInBogota, type extraCreateSchema, type extraPaySchema, type ExtraStatus } from '@travelcol/contracts';
import type { Prisma } from '../../generated/prisma/client';
>>>>>>> origin/main
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { pageArgs } from '../../common/pagination';
import { bogotaDayRange } from '../../common/time';
import { NotificationsService } from '../notifications/notifications.service';
import { PUBLISHABLE, publicSelect, toPublicBusiness } from '../businesses/businesses.service';

const PAGE = 30;
const SEMANA = 7 * 86_400_000;
/** Cuántos negocios muestra la vitrina de temporada a la vez. */
const VITRINA_MAX = 6;

const extraSelect = {
  id: true, code: true, type: true, status: true, startsAt: true, endsAt: true, weeks: true, priceCop: true,
  paidAt: true, paymentMethod: true, paymentReference: true, cancelledAt: true, cancelReason: true, createdAt: true,
  business: { select: { id: true, slug: true, name: true } },
  event: { select: { id: true, slug: true, title: true } },
  destination: { select: { slug: true, name: true } },
} satisfies Prisma.PromoExtraSelect;

const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;
<<<<<<< HEAD
const CONFIG_KEY = 'extras_config';
/** Una solicitud de vitrina sin pagar reserva su cupo por 2 días. */
const RESERVA_MS = 2 * 86_400_000;
/** Cuántas semanas hacia adelante se ofrecen vitrinas. */
const HORIZONTE_DIAS = 180;
=======
>>>>>>> origin/main

/** Extras a la carta: impulso de temporada (vitrina) y evento destacado. */
@Injectable()
export class ExtrasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Extras pagados y vigentes en este momento. */
<<<<<<< HEAD
  private vigentes(now: Date, type: Prisma.PromoExtraWhereInput['type'] & string): Prisma.PromoExtraWhereInput {
    return { type, status: 'PAID', startsAt: { lte: now }, endsAt: { gt: now } };
  }

  /**
   * Vitrinas de temporada. lugar=inicio | calendario: cupos comprados para esa vitrina (todos los municipios).
   * Sin lugar, con municipio: negocios con impulso de temporada vigente en ese municipio.
   */
  async vitrina(destination?: string, lugar?: 'inicio' | 'calendario', now = new Date()) {
    const type = lugar === 'inicio' ? 'VITRINA_INICIO' : lugar === 'calendario' ? 'VITRINA_CALENDARIO' : 'IMPULSO_TEMPORADA';
    const extras = await this.prisma.promoExtra.findMany({
      where: { ...this.vigentes(now, type), ...(destination ? { destination: { slug: destination } } : {}), business: PUBLISHABLE },
      orderBy: { paidAt: 'asc' },
      select: { businessId: true },
      take: 60,
=======
  private vigentes(now: Date, type: 'IMPULSO_TEMPORADA' | 'EVENTO_DESTACADO'): Prisma.PromoExtraWhereInput {
    return { type, status: 'PAID', startsAt: { lte: now }, endsAt: { gt: now } };
  }

  /** Vitrina de temporada: negocios con impulso vigente (de un municipio o de todos). */
  async vitrina(destination?: string, now = new Date()) {
    const extras = await this.prisma.promoExtra.findMany({
      where: { ...this.vigentes(now, 'IMPULSO_TEMPORADA'), ...(destination ? { destination: { slug: destination } } : {}), business: PUBLISHABLE },
      orderBy: { paidAt: 'asc' },
      select: { businessId: true },
      take: 50,
>>>>>>> origin/main
    });
    const ids = [...new Set(extras.map((e) => e.businessId).filter((x): x is string => !!x))];
    if (!ids.length) return [];
    // Rotación diaria para que todos los que pagaron salgan arriba algún día.
    const dia = Math.floor(now.getTime() / 86_400_000);
    const orden = ids.map((_, i) => ids[(i + dia) % ids.length]!).slice(0, VITRINA_MAX);
    const rows = await this.prisma.business.findMany({ where: { id: { in: orden }, ...PUBLISHABLE }, select: publicSelect });
    return orden.map((id) => rows.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r).map(toPublicBusiness);
  }

<<<<<<< HEAD
  // ------------------------------------------------------------------ Configuración (precios y cupos)
  async config(): Promise<ExtraConfig> {
    const row = await this.prisma.platformSetting.findUnique({ where: { key: CONFIG_KEY } });
    const parsed = extraConfigSchema.safeParse(row?.value);
    if (parsed.success) return parsed.data;
    const v = (row?.value ?? {}) as Partial<ExtraConfig>;
    return { precios: { ...EXTRA_PRECIOS_DEFAULT, ...(v.precios ?? {}) }, cupos: typeof v.cupos === 'number' ? v.cupos : VITRINA_CUPOS_DEFAULT };
  }

  async setConfig(actorId: string, input: ExtraConfig) {
    await this.prisma.platformSetting.upsert({
      where: { key: CONFIG_KEY },
      create: { key: CONFIG_KEY, value: input, updatedById: actorId },
      update: { value: input, updatedById: actorId },
    });
    await this.audit.log({ actorId, action: 'PROMO_EXTRA_CONFIG_UPDATED', entityType: 'PlatformSetting', entityId: CONFIG_KEY, metadata: input });
    return input;
  }

  /** Solicitudes que ocupan cupo: pagadas, o sin pagar de los últimos 2 días. */
  private ocupaCupo(now: Date): Prisma.PromoExtraWhereInput {
    return { OR: [{ status: 'PAID' }, { status: 'PENDING_PAYMENT', createdAt: { gt: new Date(now.getTime() - RESERVA_MS) } }] };
  }

  /** Semanas de temporada con cupo para una vitrina en un municipio (próximos 6 meses). */
  async semanas(destination: string, type: VitrinaType, now = new Date()) {
    const d = await this.prisma.destination.findUnique({ where: { slug: destination }, select: { id: true } });
    if (!d) throw new NotFoundException('Municipio no encontrado');
    const hoy = todayInBogota(now);
    const lista = semanasDeTemporada(destination, hoy, addDays(hoy, HORIZONTE_DIAS));
    if (!lista.length) return [];
    const { cupos, precios } = await this.config();
    const desde = bogotaDayRange(lista[0]!.inicio).from;
    const usados = await this.prisma.promoExtra.groupBy({
      by: ['startsAt'], where: { type, destinationId: d.id, startsAt: { gte: desde }, ...this.ocupaCupo(now) }, _count: true,
    });
    const porInicio = new Map(usados.map((u) => [u.startsAt.getTime(), u._count]));
    return lista.map((s) => {
      const ocupados = porInicio.get(bogotaDayRange(s.inicio).from.getTime()) ?? 0;
      return { ...s, cupos, libres: Math.max(0, cupos - ocupados), priceCop: precios[type] };
    });
  }

=======
>>>>>>> origin/main
  mine(userId: string) {
    return this.prisma.promoExtra.findMany({ where: { requestedById: userId }, select: extraSelect, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  private async codigo() {
    for (let i = 0; i < 5; i++) {
      const code = `EX-${randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`;
      if (!(await this.prisma.promoExtra.findUnique({ where: { code }, select: { id: true } }))) return code;
    }
    throw new ConflictException('No fue posible generar el código. Inténtalo de nuevo.');
  }

  async create(userId: string, input: z.output<typeof extraCreateSchema>, now = new Date()) {
    let data: Omit<Prisma.PromoExtraUncheckedCreateInput, 'code' | 'requestedById'>;
    let nombre: string;
<<<<<<< HEAD
    const { precios, cupos } = await this.config();
    if (esVitrina(input.type) && 'weekStart' in input) {
      const b = await this.prisma.business.findFirst({ where: { id: input.businessId, ownerId: userId }, select: { id: true, name: true, status: true, destinationId: true, destination: { select: { slug: true } } } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (b.status !== 'ACTIVE') throw new ConflictException('Tu negocio debe estar publicado para salir en la vitrina');
      if (!esSemanaDeTemporada(b.destination.slug, input.weekStart)) {
        throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Las vitrinas solo se venden en semanas de fiestas, fechas especiales o festivos', errors: [{ path: 'weekStart', message: 'Elige una semana de temporada' }] });
      }
      if (addDays(input.weekStart, 6) < todayInBogota(now)) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Esa semana ya pasó', errors: [{ path: 'weekStart', message: 'Elige una semana que no haya terminado' }] });
      const inicio = bogotaDayRange(input.weekStart).from;
      const ocupados = await this.prisma.promoExtra.count({ where: { type: input.type, destinationId: b.destinationId, startsAt: inicio, ...this.ocupaCupo(now) } });
      if (ocupados >= cupos) throw new ConflictException('No quedan cupos en esa vitrina para esa semana. Elige otra semana.');
      data = { type: input.type, businessId: b.id, destinationId: b.destinationId, startsAt: inicio, endsAt: new Date(inicio.getTime() + SEMANA), weeks: 1, priceCop: extraPrecio(input.type, 1, precios) };
      nombre = b.name;
    } else if (input.type === 'IMPULSO_TEMPORADA') {
=======
    if (input.type === 'IMPULSO_TEMPORADA') {
>>>>>>> origin/main
      const b = await this.prisma.business.findFirst({ where: { id: input.businessId, ownerId: userId }, select: { id: true, name: true, status: true, destinationId: true } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (b.status !== 'ACTIVE') throw new ConflictException('Tu negocio debe estar publicado para salir en la vitrina');
      if (input.startDate < todayInBogota(now)) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'La fecha de inicio no puede ser anterior a hoy', errors: [{ path: 'startDate', message: 'Elige hoy o una fecha futura' }] });
      const inicio = bogotaDayRange(input.startDate).from;
<<<<<<< HEAD
      data = { type: input.type, businessId: b.id, destinationId: b.destinationId, startsAt: inicio, endsAt: new Date(inicio.getTime() + input.weeks * SEMANA), weeks: input.weeks, priceCop: extraPrecio(input.type, input.weeks, precios) };
      nombre = b.name;
    } else if (input.type === 'EVENTO_DESTACADO') {
=======
      data = { type: input.type, businessId: b.id, destinationId: b.destinationId, startsAt: inicio, endsAt: new Date(inicio.getTime() + input.weeks * SEMANA), weeks: input.weeks, priceCop: extraPrecio(input.type, input.weeks) };
      nombre = b.name;
    } else {
>>>>>>> origin/main
      const e = await this.prisma.event.findFirst({ where: { id: input.eventId, submittedById: userId }, select: { id: true, title: true, status: true, startsAt: true, endsAt: true, destinationId: true } });
      if (!e) throw new NotFoundException('Evento no encontrado');
      if (e.status !== 'PUBLISHED') throw new ConflictException('Solo se destaca un evento ya publicado en la agenda');
      const fin = e.endsAt ?? new Date(e.startsAt.getTime() + 12 * 3_600_000);
      if (fin <= now) throw new ConflictException('Este evento ya terminó');
<<<<<<< HEAD
      data = { type: input.type, eventId: e.id, destinationId: e.destinationId, startsAt: now, endsAt: fin, weeks: 1, priceCop: extraPrecio(input.type, 1, precios) };
      nombre = e.title;
    } else {
      throw new BadRequestException('Tipo de extra no válido');
    }
    const abierto = await this.prisma.promoExtra.findFirst({
      where: {
        type: data.type, status: { in: ['PENDING_PAYMENT', 'PAID'] }, endsAt: { gt: now },
        ...(data.businessId ? { businessId: data.businessId } : { eventId: data.eventId }),
        ...(esVitrina(data.type) ? { startsAt: data.startsAt } : {}),
      },
=======
      data = { type: input.type, eventId: e.id, destinationId: e.destinationId, startsAt: now, endsAt: fin, weeks: 1, priceCop: extraPrecio(input.type) };
      nombre = e.title;
    }
    const abierto = await this.prisma.promoExtra.findFirst({
      where: { type: data.type, status: { in: ['PENDING_PAYMENT', 'PAID'] }, endsAt: { gt: now }, ...(data.businessId ? { businessId: data.businessId } : { eventId: data.eventId }) },
>>>>>>> origin/main
      select: { code: true },
    });
    if (abierto) throw new ConflictException(`Ya tienes este extra pendiente o vigente (${abierto.code}).`);
    const extra = await this.prisma.promoExtra.create({ data: { ...data, code: await this.codigo(), requestedById: userId }, select: extraSelect });
    await this.audit.log({ actorId: userId, action: 'PROMO_EXTRA_CREATED', entityType: 'PromoExtra', entityId: extra.id, metadata: { code: extra.code, type: extra.type, priceCop: extra.priceCop } });
    await this.notifications.notify({ userId, type: 'PROMO_EXTRA_CREATED', title: `Recibimos tu solicitud ${extra.code}`, body: `${EXTRA_LABELS[extra.type][0]} para ${nombre} por ${cop(extra.priceCop)}. El equipo te contacta con los datos de pago (transferencia, Nequi o efectivo) y se activa cuando lo registremos.`, link: '/cuenta/extras' });
    await this.notifications.notifyAdmins({ type: 'PROMO_EXTRA_CREATED', title: `Nuevo extra ${extra.code}`, body: `${nombre} pidió «${EXTRA_LABELS[extra.type][0]}» por ${cop(extra.priceCop)}.`, link: '/admin/extras' });
    return extra;
  }

  async cancelMine(userId: string, id: string) {
    const r = await this.prisma.promoExtra.updateMany({ where: { id, requestedById: userId, status: 'PENDING_PAYMENT' }, data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: 'Cancelado por quien lo pidió' } });
    if (r.count === 0) {
      const existe = await this.prisma.promoExtra.findFirst({ where: { id, requestedById: userId }, select: { id: true } });
      if (!existe) throw new NotFoundException('Extra no encontrado');
      throw new ConflictException('Solo se cancela un extra que aún no se ha pagado');
    }
    await this.audit.log({ actorId: userId, action: 'PROMO_EXTRA_CANCELLED', entityType: 'PromoExtra', entityId: id });
    return this.prisma.promoExtra.findUniqueOrThrow({ where: { id }, select: extraSelect });
  }

  async adminList(status: ExtraStatus | undefined, page: number) {
    const where: Prisma.PromoExtraWhereInput = status ? { status } : {};
    const [items, total] = await Promise.all([
      this.prisma.promoExtra.findMany({ where, select: { ...extraSelect, requestedBy: { select: { fullName: true, email: true, phone: true } } }, orderBy: { createdAt: 'desc' }, ...pageArgs(page, PAGE) }),
      this.prisma.promoExtra.count({ where }),
    ]);
    return { items, total, page, pageSize: PAGE };
  }

  async pay(adminId: string, id: string, input: z.output<typeof extraPaySchema>) {
<<<<<<< HEAD
    const x = await this.activar(this.prisma, id, { actorId: adminId, method: input.method, reference: input.reference });
    if (!x) throw new ConflictException('Solo se registra el pago de un extra pendiente');
    return x;
  }

  /**
   * Marca pagado un extra pendiente (pago manual o Wompi aprobado). Devuelve null si ya no estaba pendiente.
   * Impulso pagado después del día de inicio: las semanas cuentan desde el pago. Vitrinas: la semana es fija.
   */
  private async activar(db: Prisma.TransactionClient | PrismaService, id: string, p: { actorId: string | null; method: string; reference: string }) {
    const now = new Date();
    const e = await db.promoExtra.findUnique({ where: { id }, select: { type: true, startsAt: true, weeks: true } });
    if (!e) throw new NotFoundException('Extra no encontrado');
    const corre = e.type === 'IMPULSO_TEMPORADA' && e.startsAt < now ? { startsAt: now, endsAt: new Date(now.getTime() + e.weeks * SEMANA) } : {};
    const r = await db.promoExtra.updateMany({ where: { id, status: 'PENDING_PAYMENT' }, data: { status: 'PAID', paidAt: now, paymentMethod: p.method, paymentReference: p.reference, ...corre } });
    if (r.count === 0) return null;
    await this.audit.log({ actorId: p.actorId, action: 'PROMO_EXTRA_PAID', entityType: 'PromoExtra', entityId: id, metadata: { method: p.method, reference: p.reference } }, db as Prisma.TransactionClient);
    const x = await db.promoExtra.findUniqueOrThrow({ where: { id }, select: { ...extraSelect, requestedById: true } });
    await this.notifications.notify({ userId: x.requestedById, type: 'PROMO_EXTRA_PAID', title: `Recibimos el pago de ${x.code}`, body: `${EXTRA_LABELS[x.type][0]} activo hasta el ${x.endsAt.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}.`, link: '/cuenta/extras' }, db as Prisma.TransactionClient);
=======
    const now = new Date();
    const e = await this.prisma.promoExtra.findUnique({ where: { id }, select: { type: true, startsAt: true, weeks: true } });
    if (!e) throw new NotFoundException('Extra no encontrado');
    // Si se paga después de la fecha de inicio, la vitrina corre desde el pago para no perder días pagados.
    const corre = e.type === 'IMPULSO_TEMPORADA' && e.startsAt < now ? { startsAt: now, endsAt: new Date(now.getTime() + e.weeks * SEMANA) } : {};
    const r = await this.prisma.promoExtra.updateMany({ where: { id, status: 'PENDING_PAYMENT' }, data: { status: 'PAID', paidAt: now, paymentMethod: input.method, paymentReference: input.reference, ...corre } });
    if (r.count === 0) throw new ConflictException('Solo se registra el pago de un extra pendiente');
    await this.audit.log({ actorId: adminId, action: 'PROMO_EXTRA_PAID', entityType: 'PromoExtra', entityId: id, metadata: { method: input.method, reference: input.reference } });
    const x = await this.prisma.promoExtra.findUniqueOrThrow({ where: { id }, select: { ...extraSelect, requestedById: true } });
    await this.notifications.notify({ userId: x.requestedById, type: 'PROMO_EXTRA_PAID', title: `Recibimos el pago de ${x.code}`, body: `${EXTRA_LABELS[x.type][0]} activo hasta el ${x.endsAt.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}.`, link: '/cuenta/extras' });
>>>>>>> origin/main
    const { requestedById: _r, ...rest } = x;
    return rest;
  }

<<<<<<< HEAD
  // ------------------------------------------------------------------ Pago con Wompi
  /** Prepara el pago de un extra pendiente en Wompi Web Checkout; se activa solo con el webhook aprobado. */
  async checkout(userId: string, id: string): Promise<CheckoutDto> {
    const e = env();
    if (!(e.WOMPI_PUBLIC_KEY && e.WOMPI_INTEGRITY_SECRET && e.WOMPI_EVENTS_SECRET)) {
      throw new ServiceUnavailableException('Los pagos en línea no están configurados en este entorno (faltan llaves de Wompi).');
    }
    const x = await this.prisma.promoExtra.findFirst({ where: { id, requestedById: userId }, include: { requestedBy: { select: { email: true, fullName: true } } } });
    if (!x) throw new NotFoundException('Extra no encontrado');
    if (x.status !== 'PENDING_PAYMENT') throw new ConflictException('Este extra ya está pagado o cancelado');
    const amountInCents = toCents(x.priceCop);
    const reference = `${x.code}-${humanCode(6)}`;
    const attempt = await this.prisma.promoExtraPayment.create({
      data: { extraId: x.id, reference, environment: e.WOMPI_ENV, amountInCents: BigInt(amountInCents), currency: 'COP', createdById: userId },
    });
    await this.audit.log({ actorId: userId, action: 'PROMO_EXTRA_CHECKOUT_STARTED', entityType: 'PromoExtra', entityId: x.id, metadata: { reference, amountInCents } });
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
        'redirect-url': `${e.WEB_URL}/cuenta/extras?pago=${x.id}`,
        'customer-data:email': x.requestedBy.email,
        'customer-data:full-name': x.requestedBy.fullName,
      },
    };
  }

  /** Aplica una transacción de Wompi ya verificada a un intento de pago de extra; null si la referencia no es de extras. */
  async applyWompiTransaction(t: WompiTransaction): Promise<{ outcome: 'PROCESSED' | 'DUPLICATE' | 'MISMATCH' | 'STALE' } | null> {
    const attempt = await this.prisma.promoExtraPayment.findUnique({ where: { reference: t.reference }, include: { extra: { select: { priceCop: true, code: true } } } });
    if (!attempt) return null;
    const amountOk = BigInt(t.amount_in_cents) === attempt.amountInCents && t.currency === attempt.currency && attempt.amountInCents === BigInt(toCents(attempt.extra.priceCop));
    const txIdOk = !attempt.providerTransactionId || attempt.providerTransactionId === t.id;
    if (!amountOk || !txIdOk) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Discrepancia en pago de extra', body: `${attempt.reference}: importe, moneda o transacción no coinciden`, link: '/admin/extras' });
      return { outcome: 'MISMATCH' };
    }
    const next = mapWompiStatus(t.status);
    if (!next) return { outcome: 'MISMATCH' };
    if (next === attempt.status) return { outcome: 'DUPLICATE' };
    if (!canTransitionPayment(attempt.status, next)) return { outcome: 'STALE' };
    let yaPagado = false;
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.promoExtraPayment.updateMany({
        where: { id: attempt.id, status: attempt.status },
        data: {
          status: next, providerTransactionId: t.id, lastEventAt: new Date(),
          paymentMethodType: t.payment_method_type?.slice(0, 40) ?? null,
          statusMessage: t.status_message?.slice(0, 300) ?? null,
          approvedAt: next === 'APPROVED' ? new Date() : undefined,
        },
      });
      if (updated.count !== 1 || next !== 'APPROVED') return;
      yaPagado = (await this.activar(tx, attempt.extraId, { actorId: null, method: 'WOMPI', reference: t.id })) === null;
    });
    if (yaPagado) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Extra pagado dos veces o cancelado', body: `${attempt.reference}: el extra ${attempt.extra.code} ya no estaba pendiente. Reembolsa en Wompi.`, link: '/admin/extras' });
    }
    return { outcome: 'PROCESSED' };
  }

=======
>>>>>>> origin/main
  async adminCancel(adminId: string, id: string, reason: string) {
    const r = await this.prisma.promoExtra.updateMany({ where: { id, status: { in: ['PENDING_PAYMENT', 'PAID'] } }, data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason } });
    if (r.count === 0) throw new ConflictException('Este extra ya no se puede cancelar');
    await this.audit.log({ actorId: adminId, action: 'PROMO_EXTRA_CANCELLED', entityType: 'PromoExtra', entityId: id, metadata: { reason } });
    const x = await this.prisma.promoExtra.findUniqueOrThrow({ where: { id }, select: { ...extraSelect, requestedById: true } });
    await this.notifications.notify({ userId: x.requestedById, type: 'PROMO_EXTRA_CANCELLED', title: `Extra ${x.code} cancelado`, body: reason, link: '/cuenta/extras' });
    const { requestedById: _r, ...rest } = x;
    return rest;
  }
}
