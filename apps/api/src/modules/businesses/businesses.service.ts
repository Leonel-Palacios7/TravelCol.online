import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma, type BusinessInvoiceStatus, type BusinessStatus } from '../../generated/prisma/client';
import type { z } from 'zod';
import type {
  adminBusinessListSchema, adminInvoiceListSchema, businessCreateSchema, businessSearchSchema, businessUpdateSchema, invoicePaySchema,
} from '@travelcol/contracts';
import { bonoPrepago, isOpenAt, mesesTexto, toCents, WELCOME_BONUS_MONTHS, weeklyHoursSchema, type CheckoutDto, type planMonthsAdjustSchema } from '@travelcol/contracts';
import { fechaLarga, medioPago, pesos } from '../notifications/mail-template';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { humanCode } from '../../common/crypto';
import { pageArgs } from '../../common/pagination';
import { uniqueSlug } from '../../common/slug';
import {
  addMonths, coverageAfterPayment, dueDateFor, needsRenewalInvoice, shouldSuspendForDebt, statusAfterPayment,
} from '../../domain/business-billing';
import { NotificationsService } from '../notifications/notifications.service';
import { canTransitionPayment, mapWompiStatus } from '../../domain/payment-state';
import { integritySignature } from '../../domain/wompi-signature';
import type { WompiTransaction } from '../payments/wompi.client';
import { PayPalClient } from '../payments/paypal.client';
import type { AuthUser } from '../../common/auth.decorators';

/** Máximo de negocios que una misma cuenta puede registrar (evita abuso). */
const MAX_BUSINESSES_PER_OWNER = 10;
const OPEN_INVOICE: BusinessInvoiceStatus[] = ['PENDING', 'OVERDUE'];

/** Campos públicos: nunca se exponen datos del dueño, notas internas ni pagos. */
export const publicSelect = {
  id: true, slug: true, name: true, description: true, address: true, neighborhood: true, phone: true, whatsapp: true,
  openingHours: true, website: true, isOnline: true, isDemo: true, weeklyHours: true, latitude: true, longitude: true, ratingAvg: true, ratingCount: true,
  verifiedAt: true, responseRate: true, responseMinutes: true, rntNumber: true, rntVerifiedAt: true,
  category: { select: { slug: true, name: true, icon: true, adultsOnly: true, supportsLodging: true } },
  destination: { select: { slug: true, name: true, department: true } },
  plan: { select: { slug: true, name: true, isFeatured: true } },
  // Tarifa más baja de sus habitaciones activas ("desde $X la noche").
  rooms: { where: { isActive: true }, orderBy: { basePriceCop: 'asc' }, take: 1, select: { basePriceCop: true } },
} satisfies Prisma.BusinessSelect;

type Actor = Pick<AuthUser, 'id' | 'role'>;
type PublicRow = Prisma.BusinessGetPayload<{ select: typeof publicSelect }>;

/** Convierte decimales a números y valida el horario guardado (si está corrupto, se omite). */
export function toPublicBusiness(b: PublicRow) {
  const hours = weeklyHoursSchema.safeParse(b.weeklyHours);
  const { latitude, longitude, ratingAvg, weeklyHours: _raw, rooms, verifiedAt, rntNumber, rntVerifiedAt, ...rest } = b;
  return {
    ...rest,
    lodgingFromCop: rooms[0]?.basePriceCop ?? null,
    weeklyHours: hours.success ? hours.data : null,
    location: latitude != null && longitude != null ? { lat: Number(latitude), lng: Number(longitude) } : null,
    rating: { avg: Number(ratingAvg), count: b.ratingCount },
    verified: verifiedAt != null,
    /** Número de RNT solo si la administración lo verificó. */
    rnt: rntVerifiedAt && rntNumber ? rntNumber : null,
    lodgingEnabled: b.category.supportsLodging && rntVerifiedAt != null,
  };
}

/** Traduce los campos del formulario a columnas: ubicación → lat/lng; null borra horario o ubicación. */
function toBusinessData<T extends { weeklyHours?: unknown; location?: { lat: number; lng: number } | null }>(input: T) {
  const { location, weeklyHours, ...rest } = input;
  return {
    ...rest,
    ...(weeklyHours === undefined ? {} : { weeklyHours: weeklyHours === null ? Prisma.DbNull : (weeklyHours as Prisma.InputJsonValue) }),
    ...(location === undefined ? {} : { latitude: location?.lat ?? null, longitude: location?.lng ?? null }),
  };
}

/** Tope de negocios evaluados en memoria con el filtro "abierto ahora" (el directorio es municipal). */
const OPEN_NOW_SCAN = 2000;

@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly paypal: PayPalClient,
  ) {}

  // ------------------------------------------------------------------ Público
  categories() {
    return this.prisma.businessCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true, slug: true, name: true, description: true, icon: true, adultsOnly: true, supportsLodging: true,
        _count: { select: { businesses: { where: { status: 'ACTIVE' } } } },
      },
    });
  }

  plans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, slug: true, name: true, description: true, priceCop: true, features: true, isFeatured: true },
    });
  }

  /** Hoteles con al menos un tipo de habitación libre todas las noches del rango y cupo para los huéspedes. */
  private async lodgingAvailableIds(llegada: string, salida: string, huespedes: number) {
    const rows = await this.prisma.$queryRaw<Array<{ business_id: string }>>`
      SELECT DISTINCT r.business_id
      FROM lodging_rooms r
      WHERE r.is_active AND r.max_guests >= ${huespedes}
        AND NOT EXISTS (
          SELECT 1 FROM lodging_nights n
          WHERE n.room_id = r.id AND n.date >= ${llegada}::date AND n.date < ${salida}::date
            AND (n.closed OR n.reserved_units >= r.units)
        )`;
    return rows.map((r) => r.business_id);
  }

  async search(q: z.output<typeof businessSearchSchema>, now = new Date()) {
    const disponibles = q.llegada && q.salida ? await this.lodgingAvailableIds(q.llegada, q.salida, q.huespedes ?? 1) : undefined;
    const where: Prisma.BusinessWhereInput = {
      status: 'ACTIVE',
      id: disponibles ? { in: disponibles } : undefined,
      verifiedAt: q.verificado ? { not: null } : undefined,
      category: q.category ? { slug: q.category } : undefined,
      destination: q.destination ? { slug: q.destination } : undefined,
      whatsapp: q.whatsapp ? { not: null } : undefined,
      isOnline: q.enLinea ? true : undefined,
      ratingAvg: q.calificacion ? { gte: q.calificacion } : undefined,
      OR: q.q
        ? [
            { name: { contains: q.q, mode: 'insensitive' } },
            { description: { contains: q.q, mode: 'insensitive' } },
            { neighborhood: { contains: q.q, mode: 'insensitive' } },
          ]
        : undefined,
    };
    const orderBy: Prisma.BusinessOrderByWithRelationInput[] =
      q.orden === 'calificacion' ? [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }, { name: 'asc' }]
      : q.orden === 'nombre' ? [{ name: 'asc' }]
      : q.orden === 'recientes' ? [{ createdAt: 'desc' }]
      // Planes destacados primero (Premium antes que Destacado); luego los más recientes.
      : [{ plan: { isFeatured: 'desc' } }, { plan: { sortOrder: 'desc' } }, { createdAt: 'desc' }];

    if (q.abierto) {
      // El horario es JSON por negocio: se filtra en memoria y luego se pagina sobre los ids abiertos.
      const candidates = await this.prisma.business.findMany({ where: { ...where, weeklyHours: { not: Prisma.AnyNull } }, orderBy, take: OPEN_NOW_SCAN, select: { id: true, weeklyHours: true } });
      const openIds = candidates.filter((c) => { const h = weeklyHoursSchema.safeParse(c.weeklyHours); return h.success && isOpenAt(h.data, now); }).map((c) => c.id);
      const pageIds = openIds.slice((q.page - 1) * q.pageSize, q.page * q.pageSize);
      const rows = await this.prisma.business.findMany({ where: { id: { in: pageIds } }, select: publicSelect });
      const byId = new Map(rows.map((r) => [r.id, r]));
      const items = pageIds.map((id) => byId.get(id)).filter((r): r is PublicRow => !!r).map(toPublicBusiness);
      return { items, total: openIds.length, page: q.page, pageSize: q.pageSize };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({ where, orderBy, ...pageArgs(q.page, q.pageSize), select: publicSelect }),
    ]);
    return { items: items.map(toPublicBusiness), total, page: q.page, pageSize: q.pageSize };
  }

  async bySlug(slug: string) {
    const b = await this.prisma.business.findFirst({ where: { slug, status: 'ACTIVE' }, select: publicSelect });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    return toPublicBusiness(b);
  }

  sitemapEntries() {
    return this.prisma.business.findMany({ where: { status: 'ACTIVE' }, select: { slug: true, updatedAt: true }, take: 5000 });
  }

  // ------------------------------------------------------------------ Dueño
  async mine(ownerId: string) {
    const rows = await this.prisma.business.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { name: true, slug: true, supportsLodging: true } },
        destination: { select: { name: true } },
        plan: { select: { id: true, name: true, priceCop: true } },
        invoices: { orderBy: { periodStart: 'desc' }, take: 12, omit: { recordedById: true } },
      },
      omit: { reviewedById: true },
    });
    return rows.map(({ latitude, longitude, ratingAvg, ...b }) => ({
      ...b,
      location: latitude != null && longitude != null ? { lat: Number(latitude), lng: Number(longitude) } : null,
      rating: { avg: Number(ratingAvg), count: b.ratingCount },
    }));
  }

  async create(user: AuthUser, input: z.output<typeof businessCreateSchema>, ip?: string) {
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo antes de registrar un negocio');
    const count = await this.prisma.business.count({ where: { ownerId: user.id } });
    if (count >= MAX_BUSINESSES_PER_OWNER) throw new ConflictException(`Puedes registrar hasta ${MAX_BUSINESSES_PER_OWNER} negocios por cuenta`);
    await this.assertRefs(input.categoryId, input.destinationId, input.planId);
    await this.assertRnt(input.categoryId, input.rntNumber);
    const { acceptTerms: _accepted, ...fields } = input;
    const data = toBusinessData(fields);
    const business = await this.prisma.$transaction(async (tx) => {
      const b = await tx.business.create({ data: { ...data, ownerId: user.id, slug: uniqueSlug(fields.name), status: 'PENDING_REVIEW' } });
      await this.audit.log({ actorId: user.id, action: 'BUSINESS_CREATED', entityType: 'Business', entityId: b.id, ip, metadata: { name: b.name, planId: b.planId } }, tx);
      await this.notifications.notifyAdmins({ type: 'BUSINESS_PENDING_REVIEW', title: 'Nuevo negocio por revisar', body: `${b.name} solicitó publicarse en el directorio.`, link: '/admin/negocios' }, tx);
      return b;
    });
    return { id: business.id, slug: business.slug, status: business.status };
  }

  async update(user: AuthUser, id: string, input: z.output<typeof businessUpdateSchema>) {
    const b = await this.prisma.business.findUnique({ where: { id } });
    // 404 también si no es suyo: no revelamos negocios ajenos.
    if (!b || b.ownerId !== user.id) throw new NotFoundException('Negocio no encontrado');
    if (b.status === 'REJECTED') throw new ConflictException('Este negocio no fue aprobado; registra uno nuevo con los datos corregidos');
    if (input.categoryId || input.destinationId || input.planId) await this.assertRefs(input.categoryId, input.destinationId, input.planId);
    if (input.categoryId || input.rntNumber !== undefined) {
      await this.assertRnt(input.categoryId ?? b.categoryId, input.rntNumber === undefined ? b.rntNumber : input.rntNumber);
    }
    // Presencial o virtual con los datos ya guardados: el virtual necesita su sitio web; el presencial, dirección.
    const online = input.isOnline ?? b.isOnline;
    const website = input.website !== undefined ? input.website : b.website;
    const address = input.address ?? b.address;
    if (online && !website) throw new BadRequestException('Un negocio en línea necesita la dirección de su sitio web (https://…)');
    if (!online && address.trim().length < 5) throw new BadRequestException('Escribe la dirección del negocio (al menos 5 caracteres)');
    // Cambio de plan. Gratis → pago: el plan nuevo empieza al pagar su primera cuota (se emite ya).
    // Pago → Gratis: se anulan las cuotas abiertas y, si no estaba desactivado por moderación, se publica.
    let planPendiente: { id: string; priceCop: number } | null = null;
    let aGratis = false;
    if (input.planId && input.planId !== b.planId) {
      const [actual, nuevo] = await Promise.all([
        this.prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: b.planId }, select: { priceCop: true } }),
        this.prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: input.planId }, select: { id: true, priceCop: true } }),
      ]);
      if (actual.priceCop === 0 && nuevo.priceCop > 0 && b.status === 'ACTIVE') planPendiente = nuevo;
      if (nuevo.priceCop === 0 && actual.priceCop > 0) aGratis = true;
    }
    // Si cambia el número de RNT, hay que volver a verificarlo antes de vender habitaciones.
    const rntChanged = input.rntNumber !== undefined && (input.rntNumber ?? null) !== b.rntNumber;
    await this.prisma.$transaction(async (tx) => {
      const data = toBusinessData(input);
      if (planPendiente) delete (data as { planId?: string }).planId;
      await tx.business.update({ where: { id }, data: { ...data, ...(rntChanged ? { rntVerifiedAt: null } : {}) } });
      if (planPendiente) {
        const abiertas = await tx.businessInvoice.count({ where: { businessId: id, status: { in: OPEN_INVOICE } } });
        if (abiertas === 0) {
          const meses = input.billingMonths ?? b.billingMonths;
          const inv = await this.createInvoice(tx, id, planPendiente.id, planPendiente.priceCop, new Date(), meses, bonoPrepago(meses));
          await this.notifications.notify({
            userId: b.ownerId, type: 'BUSINESS_INVOICE_ISSUED', link: '/cuenta/negocios',
            title: `Mejora de plan de ${b.name}`,
            body: `Paga la cuota ${inv.code} y tu negocio pasa al nuevo plan de inmediato. Mientras tanto sigue publicado gratis.`,
          }, tx);
        }
      }
      if (aGratis) {
        await tx.businessInvoice.updateMany({ where: { businessId: id, status: { in: OPEN_INVOICE } }, data: { status: 'VOID', notes: 'Cambio al plan Gratis' } });
        const porModeracion = b.status === 'SUSPENDED' && (await tx.auditLog.count({ where: { entityId: id, action: 'BUSINESS_SUSPENDED' } })) > 0;
        if ((b.status === 'PENDING_PAYMENT' || b.status === 'SUSPENDED') && !porModeracion) {
          await tx.business.update({ where: { id }, data: { status: 'ACTIVE', suspendedAt: null } });
        }
      }
      await this.audit.log({ actorId: user.id, action: 'BUSINESS_UPDATED', entityType: 'Business', entityId: id, metadata: { fields: Object.keys(input) } }, tx);
    });
    return { ok: true };
  }

  /** Ley 2068 de 2020, art. 38: los hoteles y hospedajes deben tener RNT para anunciarse. */
  private async assertRnt(categoryId: string, rntNumber: string | null | undefined) {
    const cat = await this.prisma.businessCategory.findUnique({ where: { id: categoryId }, select: { supportsLodging: true } });
    if (cat?.supportsLodging && !rntNumber) {
      throw new BadRequestException('Los hoteles y hospedajes deben registrar su número de RNT (Ley 2068 de 2020, art. 38).');
    }
  }

  private async assertRefs(categoryId?: string, destinationId?: string, planId?: string) {
    const [cat, dest, plan] = await Promise.all([
      categoryId ? this.prisma.businessCategory.findFirst({ where: { id: categoryId, isActive: true } }) : true,
      destinationId ? this.prisma.destination.findFirst({ where: { id: destinationId, isActive: true } }) : true,
      planId ? this.prisma.subscriptionPlan.findFirst({ where: { id: planId, isActive: true } }) : true,
    ]);
    if (!cat) throw new BadRequestException('Categoría no válida');
    if (!dest) throw new BadRequestException('Destino no válido');
    if (!plan) throw new BadRequestException('Plan no válido');
  }

  // ------------------------------------------------------------------ Administración
  async adminList(q: z.output<typeof adminBusinessListSchema>) {
    const where: Prisma.BusinessWhereInput = {
      status: q.status,
      name: q.q ? { contains: q.q, mode: 'insensitive' } : undefined,
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...pageArgs(q.page, q.pageSize),
        include: {
          owner: { select: { fullName: true, email: true } },
          category: { select: { name: true } },
          plan: { select: { name: true, priceCop: true } },
          _count: { select: { invoices: { where: { status: 'OVERDUE' } } } },
        },
      }),
    ]);
    const counts = await this.prisma.business.groupBy({ by: ['status'], _count: true });
    return { items, total, page: q.page, pageSize: q.pageSize, byStatus: Object.fromEntries(counts.map((c) => [c.status, c._count])) };
  }

  async adminInvoices(q: z.output<typeof adminInvoiceListSchema>) {
    const where: Prisma.BusinessInvoiceWhereInput = { status: q.status };
    const [total, items, totals] = await this.prisma.$transaction([
      this.prisma.businessInvoice.count({ where }),
      this.prisma.businessInvoice.findMany({
        where,
        orderBy: [{ dueAt: 'asc' }],
        ...pageArgs(q.page, q.pageSize),
        include: { business: { select: { id: true, name: true, slug: true, status: true } }, plan: { select: { name: true } } },
      }),
      this.prisma.businessInvoice.groupBy({ by: ['status'], orderBy: { status: 'asc' }, _sum: { amountCop: true }, _count: true }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize, totals };
  }

  /** Aprobación: emite la primera cuota. El negocio se publica cuando esa cuota se paga. */
  async review(actor: Actor, id: string, decision: 'APPROVE' | 'REJECT', notes: string) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.business.findUnique({ where: { id }, include: { plan: true, category: { select: { supportsLodging: true } } } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (decision === 'APPROVE' && b.category.supportsLodging && !b.rntNumber) {
        throw new ConflictException('Este hospedaje no tiene número de RNT: pídeselo al dueño antes de aprobarlo (Ley 2068 de 2020, art. 38).');
      }
      const gratis = b.plan.priceCop === 0;
      const res = await tx.business.updateMany({
        where: { id, status: 'PENDING_REVIEW' },
        data: { status: decision === 'APPROVE' ? (gratis ? 'ACTIVE' : 'PENDING_PAYMENT') : 'REJECTED', reviewNotes: notes, reviewedById: actor.id, reviewedAt: new Date() },
      });
      if (res.count === 0) throw new ConflictException('El negocio ya fue revisado');
      let bonus = 0;
      if (decision === 'APPROVE' && !gratis) {
        const now = new Date();
        bonus = await this.welcomeBonus(tx, b.ownerId);
        await this.createInvoice(tx, b.id, b.plan.id, b.plan.priceCop, now, b.billingMonths, bonus + bonoPrepago(b.billingMonths));
      }
      await this.notifications.notify({
        userId: b.ownerId,
        type: 'BUSINESS_REVIEWED',
        title: decision === 'APPROVE' ? `¡${b.name} fue aprobado!` : `${b.name} no fue aprobado`,
        body: decision === 'APPROVE' && gratis
          ? 'Tu negocio ya aparece en el directorio con el plan Gratis. Cuando quieras más visibilidad, mejora tu plan desde tu cuenta.'
          : decision === 'APPROVE'
          ? `Paga tu primera cuota (${b.plan.name}, ${mesesTexto(b.billingMonths)}) para que tu negocio aparezca en el directorio.${bonus ? ` Por ser nuevo te regalamos ${mesesTexto(bonus)} adicional.` : ''}`
          : notes,
        link: '/cuenta/negocios',
      }, tx);
      await this.audit.log({ actorId: actor.id, action: `BUSINESS_${decision}`, entityType: 'Business', entityId: id, metadata: { notes } }, tx);
      return { ok: true };
    });
  }

  /** Suspensión o reactivación manual (moderación). Reactivar exige estar al día. */
  async setStatus(actor: Actor, id: string, status: 'SUSPENDED' | 'ACTIVE', reason: string) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.business.findUnique({ where: { id } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (status === 'ACTIVE') {
        if (b.status !== 'SUSPENDED') throw new ConflictException('Solo se reactiva un negocio desactivado');
        const overdue = await tx.businessInvoice.count({ where: { businessId: id, status: 'OVERDUE' } });
        const plan = await tx.subscriptionPlan.findUniqueOrThrow({ where: { id: b.planId }, select: { priceCop: true } });
        if (plan.priceCop > 0 && (overdue > 0 || !b.paidThrough || b.paidThrough <= new Date())) {
          throw new ConflictException('El negocio tiene cuotas pendientes: registra el pago para reactivarlo');
        }
      } else if (b.status !== 'ACTIVE') {
        throw new ConflictException('Solo se desactiva un negocio publicado');
      }
      await tx.business.update({ where: { id }, data: { status, suspendedAt: status === 'SUSPENDED' ? new Date() : null } });
      await this.notifications.notify({
        userId: b.ownerId, type: 'BUSINESS_STATUS', link: '/cuenta/negocios',
        title: status === 'ACTIVE' ? `${b.name} está publicado de nuevo` : `${b.name} fue desactivado`, body: reason,
      }, tx);
      await this.audit.log({ actorId: actor.id, action: `BUSINESS_${status}`, entityType: 'Business', entityId: id, metadata: { reason } }, tx);
      return { ok: true };
    });
  }

  /** Registra el pago de una cuota (una sola vez) y reactiva el negocio si queda al día. */
  async payInvoice(actor: Actor, id: string, input: z.output<typeof invoicePaySchema>, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const r = await this.settleInvoice(tx, id, { actorId: actor.id, method: input.method, reference: input.reference, notes: input.notes, ip });
      if (!r) throw new ConflictException('La cuota ya fue pagada o anulada');
      return r;
    });
  }

  /**
   * Marca una cuota abierta como pagada, extiende la cobertura y reactiva el negocio si queda al día.
   * Devuelve null si la cuota ya no estaba abierta (pagada o anulada en paralelo).
   */
  private async settleInvoice(
    tx: Tx,
    id: string,
    p: { actorId: string | null; method: string; reference?: string | null; notes?: string | null; ip?: string },
  ) {
    const inv = await tx.businessInvoice.findUnique({ where: { id }, include: { business: true } });
    if (!inv) throw new NotFoundException('Cuota no encontrada');
    const now = new Date();
    const res = await tx.businessInvoice.updateMany({
      where: { id, status: { in: OPEN_INVOICE } },
      data: { status: 'PAID', paidAt: now, paymentMethod: p.method, paymentReference: p.reference ?? null, notes: p.notes ?? undefined, recordedById: p.actorId },
    });
    if (res.count === 0) return null;
    const b = inv.business;
    const coverage = coverageAfterPayment(b.paidThrough, now, inv.months + inv.bonusMonths);
    const otherOverdue = await tx.businessInvoice.count({ where: { businessId: b.id, status: 'OVERDUE', id: { not: id } } });
    const next = statusAfterPayment(b.status, coverage, now, otherOverdue > 0);
    await tx.business.update({
      where: { id: b.id },
      data: { paidThrough: coverage, status: next, suspendedAt: next === 'ACTIVE' ? null : b.suspendedAt, planId: inv.planId },
    });
    await this.notifications.notify({
      userId: b.ownerId, type: 'BUSINESS_INVOICE_PAID', link: '/cuenta/negocios',
      title: `Pago recibido: cuota ${inv.code}`,
      body: next === 'ACTIVE'
        ? `${b.name} está publicado hasta el ${coverage.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}.`
        : `Registramos tu pago. ${b.name} aún tiene cuotas vencidas por pagar.`,
    }, tx);
    const owner = await tx.user.findUnique({ where: { id: b.ownerId }, select: { email: true, fullName: true } });
    const plan = await tx.subscriptionPlan.findUnique({ where: { id: inv.planId }, select: { name: true, priceCop: true } });
    if (owner && plan) {
      await this.notifications.queueSaleEmail(owner.email, 'BUSINESS_INVOICE_PAID', `Pago recibido: plan ${plan.name} de ${b.name} · TravelCol`, {
        nombre: owner.fullName,
        etiqueta: 'Pago recibido',
        titulo: `Plan ${plan.name} · ${b.name}`,
        intro: next === 'ACTIVE'
          ? `¡Gracias! Registramos el pago de tu plan y ${b.name} está publicado en el directorio de TravelCol.`
          : `Registramos el pago de tu cuota. ${b.name} todavía tiene cuotas vencidas: págalas para volver a publicarlo.`,
        detalle: [
          ['Cuota', inv.code],
          ['Plan', `${plan.name} (${pesos(plan.priceCop)} / mes)`],
          ['Meses pagados', mesesTexto(inv.months)],
          ...(inv.bonusMonths ? [['Regalo de bienvenida', `${mesesTexto(inv.bonusMonths)} adicional`] as [string, string]] : []),
          ['Publicado hasta', fechaLarga(coverage)],
          ['Medio de pago', medioPago(p.method)],
        ],
        total: pesos(inv.amountCop),
        boton: { texto: 'Ver mi negocio', url: `${env().WEB_URL}/cuenta/negocios` },
        notas: [
          'Sin permanencia: puedes cambiar de plan o cancelar y el cambio aplica desde la siguiente cuota.',
          'Te avisamos antes de cada vencimiento. Tienes días de gracia para pagar sin perder tu publicación.',
          'Guarda este correo como soporte de tu pago.',
        ],
        motivo: 'Recibes este correo porque pagaste un plan de publicación en TravelCol.online.',
      }, tx);
    }
    await this.audit.log({
      actorId: p.actorId, action: 'BUSINESS_INVOICE_PAID', entityType: 'BusinessInvoice', entityId: id, ip: p.ip,
      metadata: { businessId: b.id, amountCop: inv.amountCop, method: p.method, reference: p.reference ?? null, status: next },
    }, tx);
    return { ok: true, status: next, paidThrough: coverage };
  }

  // ------------------------------------------------------------------ Pago con enlace Wompi
  /**
   * Prepara el pago de una cuota en Wompi Web Checkout: referencia única por intento y firma de
   * integridad. El pago solo se da por hecho cuando llega el webhook firmado (applyWompiTransaction).
   */
  async invoiceCheckout(user: AuthUser, invoiceId: string): Promise<CheckoutDto> {
    const e = env();
    if (!(e.WOMPI_PUBLIC_KEY && e.WOMPI_INTEGRITY_SECRET && e.WOMPI_EVENTS_SECRET)) {
      throw new ServiceUnavailableException('Los pagos no están configurados en este entorno (faltan llaves de Wompi).');
    }
    const inv = await this.prisma.businessInvoice.findUnique({ where: { id: invoiceId }, include: { business: { include: { owner: true } } } });
    if (!inv || inv.business.ownerId !== user.id) throw new NotFoundException('Cuota no encontrada');
    if (!OPEN_INVOICE.includes(inv.status)) throw new ConflictException('Esta cuota ya está pagada o anulada');
    if (inv.business.status === 'REJECTED' || inv.business.status === 'PENDING_REVIEW') {
      throw new ConflictException('El negocio aún no está aprobado');
    }
    const amountInCents = toCents(inv.amountCop);
    const reference = `${inv.code}-${humanCode(6)}`;
    const attempt = await this.prisma.businessInvoicePayment.create({
      data: { invoiceId: inv.id, reference, environment: e.WOMPI_ENV, amountInCents: BigInt(amountInCents), currency: 'COP', createdById: user.id },
    });
    await this.audit.log({ actorId: user.id, action: 'BUSINESS_CHECKOUT_STARTED', entityType: 'BusinessInvoice', entityId: inv.id, metadata: { reference, amountInCents } });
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
        'redirect-url': `${e.WEB_URL}/cuenta/negocios?cuota=${inv.id}`,
        'customer-data:email': inv.business.owner.email,
        'customer-data:full-name': inv.business.owner.fullName,
      },
    };
  }

  // ------------------------------------------------------------------ Pago con PayPal
  /**
   * Crea una orden de PayPal para una cuota. El cobro se hace en la moneda configurada
   * (USD convertido con PAYPAL_COP_PER_USD, o COP). El pago solo se confirma al capturar.
   */
  async invoicePaypal(user: AuthUser, invoiceId: string): Promise<{ approveUrl: string; currency: string; value: string }> {
    if (!PayPalClient.configured()) throw new ServiceUnavailableException('PayPal aún no está habilitado. Paga con Wompi (PSE, Nequi, Daviplata o tarjeta).');
    const inv = await this.prisma.businessInvoice.findUnique({ where: { id: invoiceId }, include: { business: true } });
    if (!inv || inv.business.ownerId !== user.id) throw new NotFoundException('Cuota no encontrada');
    if (!OPEN_INVOICE.includes(inv.status)) throw new ConflictException('Esta cuota ya está pagada o anulada');
    if (inv.business.status === 'REJECTED' || inv.business.status === 'PENDING_REVIEW') throw new ConflictException('El negocio aún no está aprobado');
    const e = env();
    const amount = PayPalClient.amountFor(inv.amountCop);
    const order = await this.paypal.createOrder({
      reference: `${inv.code}-${humanCode(6)}`,
      description: `TravelCol · cuota ${inv.code} · ${inv.business.name}`,
      amount,
      returnUrl: `${e.WEB_URL}/cuenta/negocios?paypal=1`,
      cancelUrl: `${e.WEB_URL}/cuenta/negocios?paypal=cancelado`,
    });
    await this.prisma.businessInvoicePayment.create({
      data: {
        invoiceId: inv.id, reference: `PP-${order.id}`, environment: e.PAYPAL_ENV === 'LIVE' ? 'PRODUCTION' : 'SANDBOX',
        amountInCents: BigInt(Math.round(Number(amount.value) * 100)), currency: amount.currency, createdById: user.id, paymentMethodType: 'PAYPAL',
      },
    });
    await this.audit.log({ actorId: user.id, action: 'BUSINESS_PAYPAL_STARTED', entityType: 'BusinessInvoice', entityId: inv.id, metadata: { orderId: order.id, ...amount } });
    return { approveUrl: order.approveUrl, ...amount };
  }

  /** Captura la orden aprobada por el cliente en PayPal y, si cuadra el importe, paga la cuota. */
  async capturePaypal(user: AuthUser, orderId: string) {
    const attempt = await this.prisma.businessInvoicePayment.findUnique({ where: { reference: `PP-${orderId}` }, include: { invoice: { include: { business: true } } } });
    if (!attempt || attempt.invoice.business.ownerId !== user.id) throw new NotFoundException('Pago de PayPal no encontrado');
    if (attempt.status === 'APPROVED') return { ok: true, status: 'APPROVED' as const };
    const cap = await this.paypal.captureOrder(orderId);
    const okAmount = cap.currency === attempt.currency && cap.value !== null && BigInt(Math.round(Number(cap.value) * 100)) === attempt.amountInCents;
    const approved = cap.status === 'COMPLETED' && cap.captureStatus === 'COMPLETED' && okAmount;
    let alreadyPaid = false;
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.businessInvoicePayment.updateMany({
        where: { id: attempt.id, status: attempt.status },
        data: {
          status: approved ? 'APPROVED' : 'DECLINED', providerTransactionId: cap.captureId, lastEventAt: new Date(),
          statusMessage: approved ? null : `PayPal: orden ${cap.status}, captura ${cap.captureStatus ?? 'sin captura'}${okAmount ? '' : ', importe o moneda no coinciden'}`.slice(0, 300),
          approvedAt: approved ? new Date() : undefined,
        },
      });
      if (updated.count !== 1 || !approved) return;
      const r = await this.settleInvoice(tx, attempt.invoiceId, { actorId: null, method: 'PAYPAL', reference: cap.captureId });
      alreadyPaid = r === null;
    });
    if (cap.status === 'COMPLETED' && !okAmount) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Discrepancia en pago con PayPal', body: `${attempt.reference}: importe o moneda no coinciden`, link: '/admin/negocios/cuotas' });
    }
    if (alreadyPaid) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Cuota pagada dos veces (PayPal)', body: `${attempt.reference}: la cuota ya no estaba abierta. Reembolsa en PayPal.`, link: '/admin/negocios/cuotas' });
    }
    if (!approved) throw new ConflictException('PayPal no confirmó el pago. No se te cobró; intenta de nuevo o paga con Wompi.');
    return { ok: true, status: 'APPROVED' as const };
  }

  /**
   * Aplica una transacción de Wompi YA VERIFICADA (firma del webhook) a un intento de pago de cuota.
   * Devuelve null si la referencia no es de cuotas, para que el módulo de pagos siga con las reservas.
   */
  async applyWompiTransaction(t: WompiTransaction): Promise<{ outcome: 'PROCESSED' | 'DUPLICATE' | 'MISMATCH' | 'STALE' } | null> {
    const attempt = await this.prisma.businessInvoicePayment.findUnique({ where: { reference: t.reference } });
    if (!attempt) return null;
    const amountOk = BigInt(t.amount_in_cents) === attempt.amountInCents && t.currency === attempt.currency;
    const txIdOk = !attempt.providerTransactionId || attempt.providerTransactionId === t.id;
    if (!amountOk || !txIdOk) {
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Discrepancia en pago de cuota', body: `${attempt.reference}: importe, moneda o transacción no coinciden`, link: '/admin/negocios' });
      return { outcome: 'MISMATCH' };
    }
    const next = mapWompiStatus(t.status);
    if (!next) return { outcome: 'MISMATCH' };
    if (next === attempt.status) return { outcome: 'DUPLICATE' };
    if (!canTransitionPayment(attempt.status, next)) return { outcome: 'STALE' };

    let alreadyPaid = false;
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.businessInvoicePayment.updateMany({
        where: { id: attempt.id, status: attempt.status },
        data: {
          status: next, providerTransactionId: t.id, lastEventAt: new Date(),
          paymentMethodType: t.payment_method_type?.slice(0, 40) ?? null,
          statusMessage: t.status_message?.slice(0, 300) ?? null,
          approvedAt: next === 'APPROVED' ? new Date() : undefined,
        },
      });
      if (updated.count !== 1) return;
      if (next === 'APPROVED') {
        const r = await this.settleInvoice(tx, attempt.invoiceId, { actorId: null, method: 'WOMPI', reference: t.id, ip: undefined });
        alreadyPaid = r === null;
      }
    });
    if (alreadyPaid) {
      // La cuota ya estaba pagada o anulada: cobro de más que se debe devolver en Wompi.
      await this.notifications.notifyAdmins({ type: 'PAYMENT_DISCREPANCY', title: 'Cuota pagada dos veces', body: `${attempt.reference}: la cuota ya no estaba abierta. Reembolsa en Wompi.`, link: '/admin/negocios' });
    }
    return { outcome: 'PROCESSED' };
  }

  /**
   * Ajuste manual de la administración: suma o resta meses a la fecha de publicación pagada
   * (cortesías o correcciones). Queda en el historial con la razón, y se avisa al dueño.
   * Si al restar la fecha queda en el pasado, el trabajo de facturación emitirá la cuota pendiente.
   */
  async adjustMonths(actor: Actor, id: string, input: z.output<typeof planMonthsAdjustSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.business.findUnique({ where: { id } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (b.status === 'REJECTED' || b.status === 'PENDING_REVIEW') throw new ConflictException('Primero aprueba el negocio');
      const now = new Date();
      const base = b.paidThrough ?? now;
      const after = addMonths(base, input.months);
      if (input.months < 0 && !b.paidThrough) throw new ConflictException('Este negocio no tiene meses pagados para restar');
      await tx.business.update({ where: { id }, data: { paidThrough: after } });
      const adj = await tx.businessPlanAdjustment.create({
        data: { businessId: id, months: input.months, reason: input.reason, actorId: actor.id, paidBefore: b.paidThrough, paidAfter: after },
      });
      const suma = input.months > 0;
      await this.notifications.notify({
        userId: b.ownerId, type: 'BUSINESS_PLAN_ADJUSTED', link: '/cuenta/negocios',
        title: suma ? `Te sumamos ${mesesTexto(input.months)} en ${b.name}` : `Ajustamos los meses de ${b.name}`,
        body: `${suma ? 'Se sumaron' : 'Se restaron'} ${mesesTexto(Math.abs(input.months))}. Tu plan queda pagado hasta el ${after.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}. Motivo: ${input.reason}`,
      }, tx);
      await this.audit.log({
        actorId: actor.id, action: 'BUSINESS_PLAN_MONTHS_ADJUSTED', entityType: 'Business', entityId: id,
        metadata: { months: input.months, reason: input.reason, before: b.paidThrough?.toISOString() ?? null, after: after.toISOString() },
      }, tx);
      return { ok: true, paidThrough: after, adjustmentId: adj.id };
    });
  }

  async planAdjustments(id: string) {
    return this.prisma.businessPlanAdjustment.findMany({ where: { businessId: id }, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  async voidInvoice(actor: Actor, id: string, reason: string) {
    return this.prisma.$transaction(async (tx) => {
      const res = await tx.businessInvoice.updateMany({ where: { id, status: { in: OPEN_INVOICE } }, data: { status: 'VOID', notes: reason } });
      if (res.count === 0) throw new ConflictException('Solo se anula una cuota pendiente o vencida');
      await this.audit.log({ actorId: actor.id, action: 'BUSINESS_INVOICE_VOID', entityType: 'BusinessInvoice', entityId: id, metadata: { reason } }, tx);
      return { ok: true };
    });
  }

  // ------------------------------------------------------------------ Facturación (trabajo periódico)
  /**
   * Regalo de bienvenida: el primer negocio de un dueño que nunca ha pagado un plan recibe
   * WELCOME_BONUS_MONTHS meses extra en su primera cuota. Una sola vez por dueño.
   */
  private async welcomeBonus(tx: Tx, ownerId: string) {
    const previo = await tx.businessInvoice.count({
      where: { business: { ownerId }, OR: [{ status: 'PAID' }, { bonusMonths: { gt: 0 } }] },
    });
    return previo === 0 ? WELCOME_BONUS_MONTHS : 0;
  }

  /** `months` = meses que se cobran; `bonusMonths` = meses de regalo que suma la cuota. */
  private async createInvoice(tx: Tx, businessId: string, planId: string, priceCop: number, periodStart: Date, months = 1, bonusMonths = 0) {
    // (business_id, period_start) único: si ya existe, no se duplica.
    const exists = await tx.businessInvoice.findUnique({ where: { businessId_periodStart: { businessId, periodStart } } });
    if (exists) return exists;
    return tx.businessInvoice.create({
      data: {
        code: `NG-${humanCode(8)}`,
        businessId, planId, amountCop: priceCop * months, months, bonusMonths, periodStart,
        periodEnd: addMonths(periodStart, months + bonusMonths),
        dueAt: dueDateFor(periodStart, env().BUSINESS_GRACE_DAYS),
      },
    });
  }

  /**
   * 1) Emite la cuota del mes siguiente a los negocios publicados que están por vencer.
   * 2) Marca como vencidas las cuotas no pagadas a tiempo y desactiva a sus negocios.
   * Idempotente y seguro con varias instancias (actualizaciones condicionales + índice único).
   */
  async runBilling(now = new Date()): Promise<{ issued: number; overdue: number; suspended: number }> {
    const { BUSINESS_RENEWAL_NOTICE_DAYS: notice } = env();
    let issued = 0;
    const renewal = await this.prisma.business.findMany({
      where: { status: 'ACTIVE', plan: { priceCop: { gt: 0 } }, paidThrough: { lte: new Date(now.getTime() + notice * 86_400_000) } },
      include: { plan: true },
      take: 500,
    });
    for (const b of renewal) {
      if (!needsRenewalInvoice(b.status, b.paidThrough, now, notice)) continue;
      const open = await this.prisma.businessInvoice.count({ where: { businessId: b.id, status: { in: OPEN_INVOICE } } });
      if (open > 0) continue;
      try {
        await this.prisma.$transaction(async (tx) => {
          const inv = await this.createInvoice(tx, b.id, b.plan.id, b.plan.priceCop, b.paidThrough!, b.billingMonths, bonoPrepago(b.billingMonths));
          await this.notifications.notify({
            userId: b.ownerId, type: 'BUSINESS_INVOICE_ISSUED', link: '/cuenta/negocios',
            title: `Nueva cuota de ${b.name}`,
            body: `Tu cuota ${inv.code} vence el ${inv.dueAt.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}. Págala a tiempo para seguir publicado.`,
          }, tx);
        });
        issued++;
      } catch (e) {
        if ((e as { code?: string }).code !== 'P2002') throw e; // otra instancia la emitió
      }
    }

    const late = await this.prisma.businessInvoice.findMany({ where: { status: 'PENDING', dueAt: { lt: now } }, select: { id: true, businessId: true }, take: 1000 });
    let overdue = 0;
    let suspended = 0;
    for (const inv of late) {
      const r = await this.prisma.businessInvoice.updateMany({ where: { id: inv.id, status: 'PENDING' }, data: { status: 'OVERDUE' } });
      overdue += r.count;
    }
    const debtors = await this.prisma.business.findMany({
      // Una cuota vencida de una mejora de plan no desactiva a un negocio del plan Gratis.
      where: { status: 'ACTIVE', plan: { priceCop: { gt: 0 } }, invoices: { some: { status: 'OVERDUE' } } },
      select: { id: true, name: true, ownerId: true, status: true },
    });
    for (const b of debtors) {
      if (!shouldSuspendForDebt(b.status as BusinessStatus, true)) continue;
      await this.prisma.$transaction(async (tx) => {
        const r = await tx.business.updateMany({ where: { id: b.id, status: 'ACTIVE' }, data: { status: 'SUSPENDED', suspendedAt: now } });
        if (r.count === 0) return;
        suspended++;
        await this.notifications.notify({
          userId: b.ownerId, type: 'BUSINESS_SUSPENDED', link: '/cuenta/negocios',
          title: `${b.name} fue desactivado por pago pendiente`,
          body: 'Tu negocio dejó de mostrarse en el directorio. Ponte al día con la cuota vencida y lo reactivamos de inmediato.',
        }, tx);
        await this.audit.log({ action: 'BUSINESS_SUSPENDED_FOR_DEBT', entityType: 'Business', entityId: b.id }, tx);
      });
    }
    return { issued, overdue, suspended };
  }
}
