import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma, type BusinessInvoiceStatus, type BusinessStatus } from '../../generated/prisma/client';
import type { z } from 'zod';
import type {
  adminBusinessListSchema, adminInvoiceListSchema, businessCreateSchema, businessSearchSchema, businessUpdateSchema, invoicePaySchema,
} from '@travelcol/contracts';
import { dominioDe, isOpenAt, toCents, weeklyHoursSchema, WELCOME_BONUS_MONTHS, REFERRAL_BONUS_MONTHS, REFERRAL_MAX_REWARDS, annualBonusMonths, type CheckoutDto, type monthAdjustSchema } from '@travelcol/contracts';
import { mediaUrl } from '../catalog/catalog.mapper';
import { saleEmail } from '../notifications/email-templates';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { humanCode, randomToken } from '../../common/crypto';
import { DomainVerifier } from './domain-verifier';
import { pageArgs } from '../../common/pagination';
import { uniqueSlug } from '../../common/slug';
import {
  addMonths, coverageAfterPayment, dueDateFor, needsRenewalInvoice, shouldSuspendForDebt, statusAfterPayment,
} from '../../domain/business-billing';
import { NotificationsService } from '../notifications/notifications.service';
import { canTransitionPayment, mapWompiStatus } from '../../domain/payment-state';
import { integritySignature } from '../../domain/wompi-signature';
import type { WompiTransaction } from '../payments/wompi.client';
import type { AuthUser } from '../../common/auth.decorators';

/** Máximo de negocios que una misma cuenta puede registrar (evita abuso). */
const MAX_BUSINESSES_PER_OWNER = 10;
const OPEN_INVOICE: BusinessInvoiceStatus[] = ['PENDING', 'OVERDUE'];
const RNT_REQUIRED = 'Los hoteles y hospedajes deben indicar su número de Registro Nacional de Turismo (Ley 2068 de 2020, art. 38)';

/** Campos públicos: nunca se exponen datos del dueño, notas internas ni pagos. */
export const publicSelect = {
  id: true, slug: true, name: true, description: true, address: true, neighborhood: true, phone: true, whatsapp: true,
  openingHours: true, website: true, isDemo: true, weeklyHours: true, latitude: true, longitude: true, ratingAvg: true, ratingCount: true,
  verifiedAt: true, responseRate: true, responseMinutes: true, rntNumber: true, rntVerifiedAt: true,
  isOnline: true, isHybrid: true, domain: true, domainVerifiedAt: true, onlineCoverage: true,
  media: { orderBy: { sortOrder: 'asc' }, take: 40, select: { id: true, storageKey: true, alt: true, credit: true } },
  category: { select: { slug: true, name: true, icon: true, adultsOnly: true, supportsLodging: true } },
  destination: { select: { slug: true, name: true, department: true } },
  plan: { select: { slug: true, name: true, isFeatured: true, maxPhotos: true, linksEnabled: true, logoEnabled: true, hybridEnabled: true } },
  logoKey: true,
  // Tarifa más baja de sus habitaciones activas ("desde $X la noche").
  rooms: { where: { isActive: true }, orderBy: { basePriceCop: 'asc' }, take: 1, select: { basePriceCop: true } },
} satisfies Prisma.BusinessSelect;

type Actor = Pick<AuthUser, 'id' | 'role'>;
type PublicRow = Prisma.BusinessGetPayload<{ select: typeof publicSelect }>;

/** Convierte decimales a números y valida el horario guardado (si está corrupto, se omite). */
export function toPublicBusiness(b: PublicRow) {
  const hours = weeklyHoursSchema.safeParse(b.weeklyHours);
  const { latitude, longitude, ratingAvg, weeklyHours: _raw, rooms, verifiedAt, rntVerifiedAt, domainVerifiedAt, media, logoKey, ...rest } = b;
  // Cada plan muestra hasta cierta cantidad de fotos; el plan Gratis no muestra enlace (salvo la tienda en línea).
  const photos = media.slice(0, b.plan.maxPhotos).map((m) => ({ id: m.id, url: mediaUrl(m.storageKey), alt: m.alt, credit: m.credit }));
  const { maxPhotos: _max, linksEnabled, logoEnabled, hybridEnabled, ...plan } = b.plan;
  return {
    ...rest,
    plan,
    website: linksEnabled || b.isOnline ? b.website : null,
    /** Local físico y tienda en línea en la misma ficha: solo mientras el plan lo incluya (Premium). */
    isHybrid: b.isOnline && b.isHybrid && hybridEnabled,
    photos,
    /** Logo propio: solo si el plan lo incluye (Premium). */
    logoUrl: logoEnabled && logoKey ? mediaUrl(logoKey) : null,
    cover: photos[0] ?? null,
    lodgingFromCop: rooms[0]?.basePriceCop ?? null,
    weeklyHours: hours.success ? hours.data : null,
    location: latitude != null && longitude != null ? { lat: Number(latitude), lng: Number(longitude) } : null,
    rating: { avg: Number(ratingAvg), count: b.ratingCount },
    verified: verifiedAt != null,
    /** RNT verificado por la administración: muestra el sello y habilita la venta de habitaciones. */
    rntVerified: rntVerifiedAt != null,
    lodgingEnabled: b.category.supportsLodging && rntVerifiedAt != null,
    /** El negocio demostró con un registro TXT de su DNS que el dominio es suyo. */
    domainVerified: domainVerifiedAt != null,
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

/** Columnas de negocio en línea al registrar: dominio tomado de website y token de verificación. */
function onlineData(input: { isOnline?: boolean; isHybrid?: boolean; website?: string; onlineCoverage?: 'MUNICIPIO' | 'DEPARTAMENTO' | 'NACIONAL' }) {
  if (!input.isOnline) return { isOnline: false, isHybrid: false, domain: null, domainToken: null, onlineCoverage: null };
  return { isOnline: true, isHybrid: !!input.isHybrid, domain: dominioDe(input.website), domainToken: randomToken(18), onlineCoverage: input.onlineCoverage ?? 'NACIONAL' };
}

/**
 * Ley 2068 de 2020, art. 38: no se publican hoteles ni hospedajes sin Registro Nacional de Turismo.
 * Se suma a cualquier consulta pública de negocios.
 */
export const PUBLISHABLE: Prisma.BusinessWhereInput = { status: 'ACTIVE', NOT: { category: { supportsLodging: true }, rntNumber: null } };

/** Tope de negocios evaluados en memoria con el filtro "abierto ahora" (el directorio es municipal). */
const OPEN_NOW_SCAN = 2000;

@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly domains: DomainVerifier,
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
      select: { id: true, slug: true, name: true, nameEn: true, description: true, descriptionEn: true, priceCop: true, features: true, isFeatured: true, maxPhotos: true, statsEnabled: true, linksEnabled: true, hybridEnabled: true },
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
      ...PUBLISHABLE,
      id: disponibles ? { in: disponibles } : undefined,
      verifiedAt: q.verificado ? { not: null } : undefined,
      isOnline: q.enLinea === '1' ? true : undefined,
      // Con local: incluye a los Premium que además venden en línea (local físico + tienda).
      AND: q.enLinea === '0' ? [{ OR: [{ isOnline: false }, { isHybrid: true, plan: { hybridEnabled: true } }] }] : undefined,
      domainVerifiedAt: q.dominio ? { not: null } : undefined,
      category: q.category ? { slug: q.category } : undefined,
      destination: q.destination ? { slug: q.destination } : undefined,
      whatsapp: q.whatsapp ? { not: null } : undefined,
      ratingAvg: q.calificacion ? { gte: q.calificacion } : undefined,
      OR: q.q
        ? [
            { name: { contains: q.q, mode: 'insensitive' } },
            { description: { contains: q.q, mode: 'insensitive' } },
            { neighborhood: { contains: q.q, mode: 'insensitive' } },
            { domain: { contains: q.q.toLowerCase() } },
          ]
        : undefined,
    };
    const orderBy: Prisma.BusinessOrderByWithRelationInput[] =
      q.orden === 'calificacion' ? [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }, { name: 'asc' }]
      : q.orden === 'nombre' ? [{ name: 'asc' }]
      : q.orden === 'recientes' ? [{ createdAt: 'desc' }]
      // Planes destacados primero (Premium antes que Destacado); en línea, dominio verificado antes; luego los más recientes.
      : [{ plan: { isFeatured: 'desc' } }, { plan: { sortOrder: 'desc' } }, ...(q.enLinea === '1' ? [{ domainVerifiedAt: { sort: 'desc', nulls: 'last' } } as const] : []), { createdAt: 'desc' }];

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

    // Impulso de temporada pagado y vigente: hasta 3 negocios primero en el orden por defecto, con «Patrocinado».
    const patrocinados = q.orden !== 'destacados' ? [] : (await this.patrocinados(where, now)).slice(0, q.pageSize);
    const ids = patrocinados.map((p) => p.id);
    const n = ids.length;
    const resto: Prisma.BusinessWhereInput = n ? { AND: [where, { id: { notIn: ids } }] } : where;
    const skip = q.page === 1 ? 0 : Math.max(0, (q.page - 1) * q.pageSize - n);
    const take = q.page === 1 ? Math.max(0, q.pageSize - n) : q.pageSize;
    const [total, items] = await this.prisma.$transaction([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({ where: resto, orderBy, skip, take, select: publicSelect }),
    ]);
    const filas = q.page === 1 ? [...patrocinados, ...items] : items;
    return { items: filas.map((b) => ({ ...toPublicBusiness(b), sponsored: ids.includes(b.id) })), total, page: q.page, pageSize: q.pageSize };
  }

  /** Negocios con impulso de temporada vigente que cumplen el filtro; rotan cada día. */
  private async patrocinados(where: Prisma.BusinessWhereInput, now: Date) {
    const rows = await this.prisma.business.findMany({
      where: { AND: [where, { promoExtras: { some: { type: 'IMPULSO_TEMPORADA', status: 'PAID', startsAt: { lte: now }, endsAt: { gt: now } } } }] },
      orderBy: { id: 'asc' }, take: 30, select: publicSelect,
    });
    const dia = Math.floor(now.getTime() / 86_400_000);
    return rows.map((_, i) => rows[(i + dia) % rows.length]!).slice(0, 3);
  }

  async bySlug(slug: string) {
    const b = await this.prisma.business.findFirst({ where: { slug, ...PUBLISHABLE }, select: publicSelect });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    return toPublicBusiness(b);
  }

  sitemapEntries() {
    return this.prisma.business.findMany({
      where: PUBLISHABLE,
      select: { slug: true, updatedAt: true, destination: { select: { slug: true } }, category: { select: { slug: true } } },
      take: 5000,
    });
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
    // Negocios creados fuera del flujo normal (p. ej. datos de ejemplo) reciben su código al verlos.
    for (const r of rows) {
      if (!r.referralCode) r.referralCode = (await this.prisma.business.update({ where: { id: r.id }, data: { referralCode: await this.newReferralCode(this.prisma as unknown as Tx) }, select: { referralCode: true } })).referralCode;
    }
    const invitados = await this.prisma.business.groupBy({ by: ['referredById'], where: { referredById: { in: rows.map((r) => r.id) } }, _count: { _all: true } });
    const premiados = await this.prisma.business.groupBy({ by: ['referredById'], where: { referredById: { in: rows.map((r) => r.id) }, referralRewardedAt: { not: null } }, _count: { _all: true } });
    const cuenta = (g: typeof invitados, id: string) => g.find((x) => x.referredById === id)?._count._all ?? 0;
    return rows.map(({ latitude, longitude, ratingAvg, ...b }) => ({
      ...b,
      location: latitude != null && longitude != null ? { lat: Number(latitude), lng: Number(longitude) } : null,
      rating: { avg: Number(ratingAvg), count: b.ratingCount },
      referrals: { invited: cuenta(invitados, b.id), rewarded: cuenta(premiados, b.id), max: REFERRAL_MAX_REWARDS, months: REFERRAL_BONUS_MONTHS },
    }));
  }

  /** Código corto para invitar negocios (sin letras que se confunden). Reintenta si por azar ya existe. */
  private async newReferralCode(tx: Tx): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const code = humanCode(8);
      if (!(await tx.business.findUnique({ where: { referralCode: code }, select: { id: true } }))) return code;
    }
    throw new ConflictException('No pudimos generar el código de referido; inténtalo de nuevo');
  }

  async create(user: AuthUser, input: z.output<typeof businessCreateSchema>, ip?: string) {
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo antes de registrar un negocio');
    const count = await this.prisma.business.count({ where: { ownerId: user.id } });
    if (count >= MAX_BUSINESSES_PER_OWNER) throw new ConflictException(`Puedes registrar hasta ${MAX_BUSINESSES_PER_OWNER} negocios por cuenta`);
    const cat = await this.assertRefs(input.categoryId, input.destinationId, input.planId);
    if (cat?.supportsLodging && !input.rntNumber) throw new BadRequestException(RNT_REQUIRED);
    const { acceptTerms: _accepted, referralCode, ...fields } = input;
    // Código de otro negocio que lo invitó: debe existir y no ser del mismo dueño.
    let referredById: string | null = null;
    if (referralCode) {
      const ref = await this.prisma.business.findUnique({ where: { referralCode }, select: { id: true, ownerId: true } });
      if (!ref) throw new BadRequestException('El código de referido no existe. Revísalo o déjalo en blanco.');
      if (ref.ownerId === user.id) throw new BadRequestException('No puedes usar el código de tu propio negocio.');
      referredById = ref.id;
    }
    const online = onlineData(fields);
    if (online.isHybrid) await this.assertHybridPlan(input.planId);
    if (online.domain) await this.assertDomainFree(online.domain);
    const soloEnLinea = online.isOnline && !online.isHybrid;
    const data = toBusinessData({ ...fields, address: fields.address ?? 'Atención en línea', ...(soloEnLinea ? { location: null } : {}) });
    const business = await this.prisma.$transaction(async (tx) => {
      const b = await tx.business.create({ data: { ...data, ...online, ownerId: user.id, slug: uniqueSlug(fields.name), status: 'PENDING_REVIEW', referralCode: await this.newReferralCode(tx), referredById } });
      await this.audit.log({ actorId: user.id, action: 'BUSINESS_CREATED', entityType: 'Business', entityId: b.id, ip, metadata: { name: b.name, planId: b.planId, ...(referredById ? { referredById } : {}) } }, tx);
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
    const category = await this.prisma.businessCategory.findUnique({ where: { id: input.categoryId ?? b.categoryId }, select: { supportsLodging: true } });
    if (category?.supportsLodging && !(input.rntNumber ?? b.rntNumber)) throw new BadRequestException(RNT_REQUIRED);
    // Si cambia el número de RNT, hay que volver a verificarlo antes de vender habitaciones.
    const rntChanged = input.rntNumber !== undefined && (input.rntNumber ?? null) !== b.rntNumber;
    // En línea: exige dominio propio; si cambia el dominio, hay que volver a demostrar que es suyo.
    const isOnline = input.isOnline ?? b.isOnline;
    const website = input.website !== undefined ? input.website : b.website;
    const domain = isOnline ? dominioDe(website) : null;
    const isHybrid = isOnline && (input.isHybrid ?? b.isHybrid);
    if (isOnline && !domain) throw new BadRequestException('Escribe la dirección de tu tienda en línea con tu dominio (https://tudominio.com)');
    if ((!isOnline || isHybrid) && !(input.address ?? b.address)) throw new BadRequestException('Escribe la dirección del local');
    if (isHybrid && (input.isHybrid || input.planId)) await this.assertHybridPlan(input.planId ?? b.planId);
    if (domain && domain !== b.domain) await this.assertDomainFree(domain, id);
    const domainData = domain === b.domain ? {} : { domain, domainToken: domain ? randomToken(18) : null, domainVerifiedAt: null };
    const { address, ...resto } = input;
    const planChange = input.planId && input.planId !== b.planId ? await this.planChange(b, input.planId, input.billingMonths ?? b.billingMonths) : null;
    if (planChange?.kind === 'upgrade-from-free' && b.status === 'SUSPENDED') throw new ConflictException('Tu negocio está desactivado: escríbenos para reactivarlo antes de cambiar de plan');
    // Prueba gratis: la primera vez que un negocio publicado sube a un plan pago, lo usa ya mismo por unos días.
    const trialDays = env().BUSINESS_TRIAL_DAYS;
    const startsTrial = planChange?.kind === 'upgrade-from-free' && b.status === 'ACTIVE' && !b.trialEndsAt && trialDays > 0;
    await this.prisma.$transaction(async (tx) => {
      const data = toBusinessData(resto);
      // Subir desde Gratis: el plan nuevo aplica al pagar la cuota de mejora (o de inmediato si empieza la prueba).
      if (planChange?.kind === 'upgrade-from-free' && b.status === 'ACTIVE' && !startsTrial) delete (data as { planId?: string }).planId;
      if (startsTrial) {
        const fin = new Date(Date.now() + trialDays * 86_400_000);
        Object.assign(data, { trialEndsAt: fin, paidThrough: fin });
      }
      await tx.business.update({ where: { id }, data: { ...data, isHybrid, ...(address ? { address } : {}), ...domainData, ...(rntChanged ? { rntVerifiedAt: null } : {}), ...(planChange?.kind === 'to-free' && b.status === 'PENDING_PAYMENT' ? { status: 'ACTIVE' as const } : {}) } });
      if (planChange?.kind === 'to-free') {
        await tx.businessInvoice.updateMany({ where: { businessId: id, status: { in: OPEN_INVOICE } }, data: { status: 'VOID', notes: 'Cambio al plan Gratis' } });
      } else if (planChange?.kind === 'upgrade-from-free' && b.status === 'ACTIVE') {
        await tx.businessInvoice.updateMany({ where: { businessId: id, status: { in: OPEN_INVOICE } }, data: { status: 'VOID', notes: 'Reemplazada por otra mejora de plan' } });
        if (startsTrial) {
          await this.audit.log({ actorId: user.id, action: 'BUSINESS_TRIAL_STARTED', entityType: 'Business', entityId: id, metadata: { planId: planChange.plan.id, days: trialDays } }, tx);
        } else {
          await this.createInvoice(tx, id, planChange.plan.id, planChange.plan.priceCop, new Date(), input.billingMonths ?? b.billingMonths);
        }
      } else if (planChange) {
        await this.repricePlanOpenInvoices(tx, id, planChange.plan.id, planChange.plan.priceCop);
      }
      if (input.billingMonths && input.billingMonths !== b.billingMonths) await this.repriceOpenInvoices(tx, id, input.billingMonths);
      await this.audit.log({ actorId: user.id, action: 'BUSINESS_UPDATED', entityType: 'Business', entityId: id, metadata: { fields: Object.keys(input) } }, tx);
    });
    return { ok: true };
  }

  /** Qué pasa al cambiar de plan: a Gratis (se anulan cuotas abiertas), desde Gratis (cuota de mejora) o entre pagos. */
  private async planChange(b: { planId: string; status: string }, planId: string, _months: number) {
    const [from, plan] = await Promise.all([
      this.prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: b.planId }, select: { priceCop: true } }),
      this.prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: planId }, select: { id: true, priceCop: true } }),
    ]);
    if (plan.priceCop === 0) return { kind: 'to-free' as const, plan };
    if (from.priceCop === 0) return { kind: 'upgrade-from-free' as const, plan };
    return { kind: 'paid' as const, plan };
  }

  /** Cambio entre planes pagos: las cuotas abiertas pasan al plan y precio nuevos. */
  private async repricePlanOpenInvoices(tx: Tx, businessId: string, planId: string, monthlyCop: number) {
    const open = await tx.businessInvoice.findMany({ where: { businessId, status: { in: OPEN_INVOICE } } });
    for (const inv of open) await tx.businessInvoice.update({ where: { id: inv.id }, data: { planId, amountCop: monthlyCop * inv.months } });
  }

  private async assertDomainFree(domain: string, exceptId?: string) {
    const taken = await this.prisma.business.findFirst({ where: { domain, ...(exceptId ? { NOT: { id: exceptId } } : {}) }, select: { id: true } });
    if (taken) throw new ConflictException('Ese dominio ya está registrado en TravelCol. Si es tuyo, escríbenos desde Contacto.');
  }

  /** Instrucciones para demostrar que el dominio es del negocio (registro TXT en su DNS). */
  async domainStatus(user: AuthUser, id: string) {
    const b = await this.prisma.business.findUnique({ where: { id }, select: { ownerId: true, isOnline: true, domain: true, domainToken: true, domainVerifiedAt: true } });
    if (!b || b.ownerId !== user.id) throw new NotFoundException('Negocio no encontrado');
    if (!b.isOnline || !b.domain) throw new BadRequestException('Este negocio no está registrado como negocio en línea');
    let token = b.domainToken;
    if (!token) {
      token = randomToken(18);
      await this.prisma.business.update({ where: { id }, data: { domainToken: token } });
    }
    return { domain: b.domain, verified: b.domainVerifiedAt != null, verifiedAt: b.domainVerifiedAt, ...this.domains.instructions(b.domain, token) };
  }

  async verifyDomain(user: AuthUser, id: string) {
    const status = await this.domainStatus(user, id);
    if (status.verified) return status;
    const ok = await this.domains.check(status.domain, status.txtValue);
    if (!ok.found) {
      throw new BadRequestException(
        ok.error
          ? `No pudimos consultar el DNS de ${status.domain} (${ok.error}). Inténtalo en unos minutos.`
          : `Aún no vemos el registro TXT en ${status.domain}. Los cambios de DNS pueden tardar hasta 24 horas en verse.`,
      );
    }
    const now = new Date();
    await this.prisma.business.update({ where: { id }, data: { domainVerifiedAt: now } });
    await this.audit.log({ actorId: user.id, action: 'BUSINESS_DOMAIN_VERIFIED', entityType: 'Business', entityId: id, metadata: { domain: status.domain } });
    return { ...status, verified: true, verifiedAt: now };
  }

  /**
   * Revisión periódica: si un negocio quitó el registro TXT (o el dominio cambió de dueño), pierde el
   * sello. Un fallo de DNS no lo quita (solo la ausencia confirmada del registro).
   */
  async recheckDomains(limit = 200) {
    const rows = await this.prisma.business.findMany({
      where: { isOnline: true, domainVerifiedAt: { not: null }, domain: { not: null }, domainToken: { not: null } },
      orderBy: { domainVerifiedAt: 'asc' }, take: limit, select: { id: true, ownerId: true, name: true, domain: true, domainToken: true },
    });
    let lost = 0;
    for (const r of rows) {
      const res = await this.domains.check(r.domain!, this.domains.instructions(r.domain!, r.domainToken!).txtValue);
      if (res.found || res.error) continue;
      await this.prisma.business.update({ where: { id: r.id }, data: { domainVerifiedAt: null } });
      await this.notifications.notify({ userId: r.ownerId, type: 'BUSINESS_DOMAIN_LOST', title: 'Tu dominio dejó de estar verificado', body: `No encontramos el registro TXT de ${r.domain}. Vuelve a publicarlo para recuperar el sello.`, link: '/cuenta/negocios' });
      lost++;
    }
    return lost;
  }

  /**
   * El dueño cambió el plazo (meses por cuota): la cuota abierta se recalcula si no tiene un pago en
   * curso. Un intento de pago creado antes con el valor viejo se rechaza al llegar (importe distinto).
   */
  private async repriceOpenInvoices(tx: Tx, businessId: string, months: number) {
    const open = await tx.businessInvoice.findMany({ where: { businessId, status: { in: OPEN_INVOICE } }, include: { plan: { select: { priceCop: true } } } });
    for (const inv of open) {
      const inFlight = await tx.businessInvoicePayment.count({ where: { invoiceId: inv.id, status: 'PENDING' } });
      if (inFlight > 0) throw new ConflictException('Hay un pago en proceso para tu cuota; espera a que termine para cambiar el plazo');
      await tx.businessInvoice.update({
        where: { id: inv.id },
        data: { months, amountCop: inv.plan.priceCop * months, periodEnd: addMonths(inv.periodStart, months) },
      });
    }
  }

  /** Local físico + tienda en línea solo con planes que lo incluyen (Premium). */
  private async assertHybridPlan(planId: string) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId }, select: { hybridEnabled: true } });
    if (!plan?.hybridEnabled) throw new BadRequestException('Tener local físico y tienda en línea en la misma ficha es parte del plan Premium');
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
    return cat === true ? null : cat;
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
      if (decision === 'APPROVE' && b.category.supportsLodging && !b.rntNumber) throw new ConflictException('No se puede aprobar un hospedaje sin RNT activo (Ley 2068 de 2020, art. 38)');
      // Plan pago aprobado: se publica de una vez con la prueba gratis (si está activa y no la ha usado).
      const trialDays = env().BUSINESS_TRIAL_DAYS;
      const trial = decision === 'APPROVE' && b.plan.priceCop > 0 && trialDays > 0 && !b.trialEndsAt;
      const trialEnd = trial ? new Date(Date.now() + trialDays * 86_400_000) : null;
      const res = await tx.business.updateMany({
        where: { id, status: 'PENDING_REVIEW' },
        // Plan Gratis: se publica al aprobarlo, sin cuota.
        data: {
          status: decision === 'APPROVE' ? (b.plan.priceCop === 0 || trial ? 'ACTIVE' : 'PENDING_PAYMENT') : 'REJECTED',
          reviewNotes: notes, reviewedById: actor.id, reviewedAt: new Date(),
          ...(trialEnd ? { trialEndsAt: trialEnd, paidThrough: trialEnd } : {}),
        },
      });
      if (res.count === 0) throw new ConflictException('El negocio ya fue revisado');
      if (decision === 'APPROVE' && b.plan.priceCop > 0 && !trial) {
        const now = new Date();
        await this.createInvoice(tx, b.id, b.plan.id, b.plan.priceCop, now, b.billingMonths);
      }
      await this.notifications.notify({
        userId: b.ownerId,
        type: 'BUSINESS_REVIEWED',
        title: decision === 'APPROVE' ? `¡${b.name} fue aprobado!` : `${b.name} no fue aprobado`,
        body: decision === 'APPROVE' && b.plan.priceCop === 0
          ? 'Tu negocio ya aparece en el directorio con el plan Gratis. Cuando quieras más visibilidad, cámbiate a Destacado o Premium.'
          : trialEnd
          ? `Ya apareces en el directorio con ${b.plan.name}: tienes ${trialDays} días gratis, hasta el ${trialEnd.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}. Antes de que terminen te llega la cuota; si no la pagas, sigues publicado con el plan Gratis. Con tu primer pago recibes además 1 mes de regalo.`
          : decision === 'APPROVE'
          ? `Paga tu primera cuota (${b.plan.name}, ${b.billingMonths} ${b.billingMonths === 1 ? 'mes' : 'meses'}) y recibe 1 mes de regalo de bienvenida. Tu negocio aparece en el directorio apenas se confirme el pago.`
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
        if (overdue > 0 || (plan.priceCop > 0 && (!b.paidThrough || b.paidThrough <= new Date()))) {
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
    const inv = await tx.businessInvoice.findUnique({ where: { id }, include: { business: { include: { owner: { select: { email: true, fullName: true } } } }, plan: { select: { name: true, priceCop: true } } } });
    if (!inv) throw new NotFoundException('Cuota no encontrada');
    const now = new Date();
    // Mes de regalo: solo en el primer pago de un negocio nuevo (nunca antes pagó una cuota).
    const paidBefore = await tx.businessInvoice.count({ where: { businessId: inv.businessId, status: 'PAID' } });
    const welcomeMonths = paidBefore === 0 ? WELCOME_BONUS_MONTHS : 0;
    // Plan anual: cada pago de 12 meses o más suma un mes más.
    const annualMonths = annualBonusMonths(inv.months);
    // Meses ganados por referidos que estaban esperando (plan Gratis o vencido): se aplican con este pago.
    const referralMonths = inv.business.referralCreditMonths;
    const bonusMonths = welcomeMonths + annualMonths + referralMonths;
    const res = await tx.businessInvoice.updateMany({
      where: { id, status: { in: OPEN_INVOICE } },
      data: { status: 'PAID', paidAt: now, paymentMethod: p.method, paymentReference: p.reference ?? null, notes: p.notes ?? undefined, recordedById: p.actorId, bonusMonths },
    });
    if (res.count === 0) return null;
    const b = inv.business;
    const coverage = coverageAfterPayment(b.paidThrough, now, inv.months + bonusMonths);
    const otherOverdue = await tx.businessInvoice.count({ where: { businessId: b.id, status: 'OVERDUE', id: { not: id } } });
    const next = statusAfterPayment(b.status, coverage, now, otherOverdue > 0);
    await tx.business.update({
      where: { id: b.id },
      data: { paidThrough: coverage, status: next, suspendedAt: next === 'ACTIVE' ? null : b.suspendedAt, planId: inv.planId, ...(referralMonths ? { referralCreditMonths: 0 } : {}) },
    });
    if (inv.amountCop > 0) await this.rewardReferrer(tx, b.id, b.referredById, b.referralRewardedAt, b.name, now);
    await this.notifications.notify({
      userId: b.ownerId, type: 'BUSINESS_INVOICE_PAID', link: '/cuenta/negocios',
      title: `Pago recibido: cuota ${inv.code}`,
      body: next === 'ACTIVE'
        ? `${b.name} está publicado hasta el ${coverage.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}.`
        : `Registramos tu pago. ${b.name} aún tiene cuotas vencidas por pagar.`,
    }, tx);
    await this.audit.log({
      actorId: p.actorId, action: 'BUSINESS_INVOICE_PAID', entityType: 'BusinessInvoice', entityId: id, ip: p.ip,
      metadata: { businessId: b.id, amountCop: inv.amountCop, months: inv.months, bonusMonths, welcomeMonths, annualMonths, referralMonths, method: p.method, reference: p.reference ?? null, status: next },
    }, tx);
    const mail = saleEmail({
      kind: 'PLAN', code: inv.code, customerName: b.owner.fullName, paidAt: now.toISOString(),
      paymentMethod: p.method, paymentReference: p.reference ?? null, totalCop: inv.amountCop,
      businessName: b.name, planName: inv.plan.name, monthlyCop: inv.plan.priceCop, months: inv.months, bonusMonths, welcomeMonths, annualMonths,
      coverageUntil: coverage.toISOString(), active: next === 'ACTIVE', link: '/cuenta/negocios',
    });
    await this.notifications.queueEmail(b.owner.email, mail.template, mail.subject, mail.payload, tx);
    return { ok: true, status: next, paidThrough: coverage, bonusMonths };
  }

  /**
   * Premia al negocio que invitó a este: cuando el invitado paga por primera vez una cuota con valor,
   * el que lo invitó gana REFERRAL_BONUS_MONTHS. Una sola vez por invitado y hasta REFERRAL_MAX_REWARDS por negocio.
   * Si el que invita tiene un plan pago al día, los meses se suman de una vez; si está en Gratis o vencido,
   * quedan como crédito y se aplican con su próximo pago (así nunca se activa algo que no pagó).
   */
  private async rewardReferrer(tx: Tx, referredId: string, referrerId: string | null, rewardedAt: Date | null, referredName: string, now: Date) {
    if (!referrerId || rewardedAt) return;
    const claimed = await tx.business.updateMany({ where: { id: referredId, referralRewardedAt: null }, data: { referralRewardedAt: now } });
    if (claimed.count === 0) return;
    const referrer = await tx.business.findUnique({ where: { id: referrerId }, include: { plan: { select: { priceCop: true } } } });
    if (!referrer) return;
    const rewarded = await tx.business.count({ where: { referredById: referrerId, referralRewardedAt: { not: null } } });
    if (rewarded > REFERRAL_MAX_REWARDS) return;
    const vigente = referrer.plan.priceCop > 0 && referrer.status === 'ACTIVE' && !!referrer.paidThrough && referrer.paidThrough.getTime() > now.getTime();
    const mes = REFERRAL_BONUS_MONTHS === 1 ? 'mes' : 'meses';
    if (vigente) {
      const after = addMonths(referrer.paidThrough!, REFERRAL_BONUS_MONTHS);
      await tx.business.update({ where: { id: referrerId }, data: { paidThrough: after } });
      await tx.businessMonthAdjustment.create({ data: { businessId: referrerId, months: REFERRAL_BONUS_MONTHS, reason: `Referido: ${referredName} pagó su plan`.slice(0, 300), actorId: referrer.ownerId, paidThroughBefore: referrer.paidThrough, paidThroughAfter: after } });
    } else {
      await tx.business.update({ where: { id: referrerId }, data: { referralCreditMonths: { increment: REFERRAL_BONUS_MONTHS } } });
    }
    await this.notifications.notify({
      userId: referrer.ownerId, type: 'BUSINESS_REFERRAL_REWARD', link: '/cuenta/negocios',
      title: `Ganaste ${REFERRAL_BONUS_MONTHS} ${mes} por invitar a ${referredName}`,
      body: vigente
        ? `${referredName} pagó su plan y sumamos ${REFERRAL_BONUS_MONTHS} ${mes} a ${referrer.name}.`
        : `${referredName} pagó su plan. Tu ${mes} de regalo se aplica con tu próximo pago de un plan pago de ${referrer.name}.`,
    }, tx);
    await this.audit.log({ actorId: null, action: 'BUSINESS_REFERRAL_REWARD', entityType: 'Business', entityId: referrerId, metadata: { referredId, months: REFERRAL_BONUS_MONTHS, applied: vigente } }, tx);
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

  /**
   * Aplica una transacción de Wompi YA VERIFICADA (firma del webhook) a un intento de pago de cuota.
   * Devuelve null si la referencia no es de cuotas, para que el módulo de pagos siga con las reservas.
   */
  async applyWompiTransaction(t: WompiTransaction): Promise<{ outcome: 'PROCESSED' | 'DUPLICATE' | 'MISMATCH' | 'STALE' } | null> {
    const attempt = await this.prisma.businessInvoicePayment.findUnique({ where: { reference: t.reference }, include: { invoice: { select: { amountCop: true } } } });
    if (!attempt) return null;
    // También debe coincidir con el valor actual de la cuota (el dueño pudo cambiar el plazo después).
    const amountOk = BigInt(t.amount_in_cents) === attempt.amountInCents && t.currency === attempt.currency
      && attempt.amountInCents === BigInt(toCents(attempt.invoice.amountCop));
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
   * La administración suma o resta meses de publicación (p. ej. una cortesía o corregir un error).
   * Queda el historial con motivo y quién lo hizo. Si la cobertura queda en el pasado, el negocio
   * publicado se desactiva; si queda vigente y estaba desactivado sin deudas, se reactiva.
   */
  async adjustMonths(actor: Actor, id: string, input: z.output<typeof monthAdjustSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.business.findUnique({ where: { id } });
      if (!b) throw new NotFoundException('Negocio no encontrado');
      if (b.status === 'PENDING_REVIEW' || b.status === 'REJECTED') throw new ConflictException('Primero aprueba el negocio');
      const now = new Date();
      const base = b.paidThrough ?? now;
      if (input.months < 0 && !b.paidThrough) throw new ConflictException('Este negocio no tiene meses pagados para restar');
      // Sumar desde hoy si ya venció (no regalar el tiempo vencido); restar siempre sobre lo pagado.
      const from = input.months > 0 && base.getTime() < now.getTime() ? now : base;
      const after = addMonths(from, input.months);
      const overdue = await tx.businessInvoice.count({ where: { businessId: id, status: 'OVERDUE' } });
      let status = b.status;
      if (after.getTime() <= now.getTime() && b.status === 'ACTIVE') status = 'SUSPENDED';
      else if (after.getTime() > now.getTime() && overdue === 0 && (b.status === 'SUSPENDED' || b.status === 'PENDING_PAYMENT')) status = 'ACTIVE';
      await tx.business.update({ where: { id }, data: { paidThrough: after, status, suspendedAt: status === 'SUSPENDED' ? (b.suspendedAt ?? now) : null } });
      const adj = await tx.businessMonthAdjustment.create({
        data: { businessId: id, months: input.months, reason: input.reason, actorId: actor.id, paidThroughBefore: b.paidThrough, paidThroughAfter: after },
      });
      const fecha = after.toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric' });
      await this.notifications.notify({
        userId: b.ownerId, type: 'BUSINESS_MONTHS_ADJUSTED', link: '/cuenta/negocios',
        title: input.months > 0 ? `Sumamos ${input.months} ${Math.abs(input.months) === 1 ? 'mes' : 'meses'} a ${b.name}` : `Corregimos los meses de ${b.name}`,
        body: `Tu publicación queda pagada hasta el ${fecha}. Motivo: ${input.reason}`,
      }, tx);
      await this.audit.log({ actorId: actor.id, action: 'BUSINESS_MONTHS_ADJUSTED', entityType: 'Business', entityId: id, metadata: { months: input.months, reason: input.reason, before: b.paidThrough?.toISOString() ?? null, after: after.toISOString(), status } }, tx);
      return { id: adj.id, paidThrough: after.toISOString(), status };
    });
  }

  async monthAdjustments(id: string) {
    const rows = await this.prisma.businessMonthAdjustment.findMany({ where: { businessId: id }, orderBy: { createdAt: 'desc' }, take: 50 });
    return rows.map((r) => ({ ...r, paidThroughBefore: r.paidThroughBefore?.toISOString() ?? null, paidThroughAfter: r.paidThroughAfter.toISOString(), createdAt: r.createdAt.toISOString() }));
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
  /** Emite una cuota por `months` meses: precio mensual × meses, sin descuento (decisión comercial). */
  private async createInvoice(tx: Tx, businessId: string, planId: string, monthlyCop: number, periodStart: Date, months = 1) {
    // (business_id, period_start) único: si ya existe, no se duplica.
    const exists = await tx.businessInvoice.findUnique({ where: { businessId_periodStart: { businessId, periodStart } } });
    if (exists) return exists;
    return tx.businessInvoice.create({
      data: {
        code: `NG-${humanCode(8)}`,
        businessId, planId, amountCop: monthlyCop * months, months, periodStart,
        periodEnd: addMonths(periodStart, months),
        dueAt: dueDateFor(periodStart, env().BUSINESS_GRACE_DAYS),
      },
    });
  }

  /**
   * 1) Emite la cuota del mes siguiente a los negocios publicados que están por vencer.
   * 2) Marca como vencidas las cuotas no pagadas a tiempo y desactiva a sus negocios.
   * Idempotente y seguro con varias instancias (actualizaciones condicionales + índice único).
   */
  /**
   * Pruebas gratis que terminaron sin pago (paidThrough no pasó del fin de la prueba): el negocio
   * sigue publicado con el plan Gratis. La cuota emitida durante la prueba queda abierta: si la paga
   * después, vuelve al plan de la cuota como cualquier mejora.
   */
  async endUnpaidTrials(now = new Date()) {
    const gratis = await this.prisma.subscriptionPlan.findFirst({ where: { priceCop: 0, isActive: true }, orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } });
    if (!gratis) return 0;
    const vencidas = await this.prisma.business.findMany({
      where: { status: 'ACTIVE', plan: { priceCop: { gt: 0 } }, trialEndsAt: { lte: now }, paidThrough: { lte: now } },
      select: { id: true, name: true, ownerId: true, trialEndsAt: true, paidThrough: true, plan: { select: { name: true } } },
      take: 500,
    });
    let n = 0;
    for (const b of vencidas) {
      // Solo si nunca pagó después de empezar la prueba (un pago extiende paidThrough más allá del fin).
      if (!b.trialEndsAt || !b.paidThrough || b.paidThrough.getTime() > b.trialEndsAt.getTime()) continue;
      await this.prisma.$transaction(async (tx) => {
        const r = await tx.business.updateMany({ where: { id: b.id, status: 'ACTIVE', paidThrough: b.paidThrough }, data: { planId: gratis.id, paidThrough: null } });
        if (r.count === 0) return;
        n++;
        await this.notifications.notify({
          userId: b.ownerId, type: 'BUSINESS_TRIAL_ENDED', link: '/cuenta/negocios',
          title: `Terminó la prueba de ${b.plan.name} de ${b.name}`,
          body: `Tu negocio sigue publicado con el plan ${gratis.name}. Si pagas la cuota pendiente vuelves a ${b.plan.name} de inmediato.`,
        }, tx);
        await this.audit.log({ action: 'BUSINESS_TRIAL_ENDED', entityType: 'Business', entityId: b.id }, tx);
      });
    }
    return n;
  }

  async runBilling(now = new Date()): Promise<{ issued: number; overdue: number; suspended: number }> {
    const { BUSINESS_RENEWAL_NOTICE_DAYS: notice } = env();
    await this.endUnpaidTrials(now);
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
          const inv = await this.createInvoice(tx, b.id, b.plan.id, b.plan.priceCop, b.paidThrough!, b.billingMonths);
          await this.notifications.notify({
            userId: b.ownerId, type: 'BUSINESS_INVOICE_ISSUED', link: '/cuenta/negocios',
            title: `Nueva cuota de ${b.name}`,
            body: b.trialEndsAt && b.paidThrough && b.paidThrough.getTime() === b.trialEndsAt.getTime()
              ? `Tu prueba gratis de ${b.plan.name} termina el ${b.trialEndsAt.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}. Paga la cuota ${inv.code} para seguir con ${b.plan.name} y recibe 1 mes de regalo; si no, sigues publicado con el plan Gratis.`
              : `Tu cuota ${inv.code} vence el ${inv.dueAt.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}. Págala a tiempo para seguir publicado.`,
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
      where: { status: 'ACTIVE', invoices: { some: { status: 'OVERDUE' } } },
      select: { id: true, name: true, ownerId: true, status: true, plan: { select: { priceCop: true } } },
    });
    for (const b of debtors) {
      // Plan Gratis con una cuota de mejora sin pagar: se anula la cuota y sigue publicado gratis.
      if (b.plan.priceCop === 0) {
        await this.prisma.businessInvoice.updateMany({ where: { businessId: b.id, status: 'OVERDUE' }, data: { status: 'VOID', notes: 'Mejora de plan no pagada: sigue en el plan Gratis' } });
        continue;
      }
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
