import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import { EXTRA_LABELS, extraPrecio, todayInBogota, type extraCreateSchema, type extraPaySchema, type ExtraStatus } from '@travelcol/contracts';
import type { Prisma } from '../../generated/prisma/client';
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

/** Extras a la carta: impulso de temporada (vitrina) y evento destacado. */
@Injectable()
export class ExtrasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Extras pagados y vigentes en este momento. */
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
    });
    const ids = [...new Set(extras.map((e) => e.businessId).filter((x): x is string => !!x))];
    if (!ids.length) return [];
    // Rotación diaria para que todos los que pagaron salgan arriba algún día.
    const dia = Math.floor(now.getTime() / 86_400_000);
    const orden = ids.map((_, i) => ids[(i + dia) % ids.length]!).slice(0, VITRINA_MAX);
    const rows = await this.prisma.business.findMany({ where: { id: { in: orden }, ...PUBLISHABLE }, select: publicSelect });
    return orden.map((id) => rows.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r).map(toPublicBusiness);
  }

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
    if (input.type === 'IMPULSO_TEMPORADA') {
      const b = await this.prisma.business.findFirst({ where: { id: input.businessId, ownerId: userId }, select: { id: true, name: true, status: true, destinationId: true } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (b.status !== 'ACTIVE') throw new ConflictException('Tu negocio debe estar publicado para salir en la vitrina');
      if (input.startDate < todayInBogota(now)) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'La fecha de inicio no puede ser anterior a hoy', errors: [{ path: 'startDate', message: 'Elige hoy o una fecha futura' }] });
      const inicio = bogotaDayRange(input.startDate).from;
      data = { type: input.type, businessId: b.id, destinationId: b.destinationId, startsAt: inicio, endsAt: new Date(inicio.getTime() + input.weeks * SEMANA), weeks: input.weeks, priceCop: extraPrecio(input.type, input.weeks) };
      nombre = b.name;
    } else {
      const e = await this.prisma.event.findFirst({ where: { id: input.eventId, submittedById: userId }, select: { id: true, title: true, status: true, startsAt: true, endsAt: true, destinationId: true } });
      if (!e) throw new NotFoundException('Evento no encontrado');
      if (e.status !== 'PUBLISHED') throw new ConflictException('Solo se destaca un evento ya publicado en la agenda');
      const fin = e.endsAt ?? new Date(e.startsAt.getTime() + 12 * 3_600_000);
      if (fin <= now) throw new ConflictException('Este evento ya terminó');
      data = { type: input.type, eventId: e.id, destinationId: e.destinationId, startsAt: now, endsAt: fin, weeks: 1, priceCop: extraPrecio(input.type) };
      nombre = e.title;
    }
    const abierto = await this.prisma.promoExtra.findFirst({
      where: { type: data.type, status: { in: ['PENDING_PAYMENT', 'PAID'] }, endsAt: { gt: now }, ...(data.businessId ? { businessId: data.businessId } : { eventId: data.eventId }) },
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
    const { requestedById: _r, ...rest } = x;
    return rest;
  }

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
