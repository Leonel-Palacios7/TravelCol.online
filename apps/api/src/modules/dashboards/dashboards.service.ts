import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { mediaUrl } from '../catalog/catalog.mapper';
import { bucketKeys, bucketStart, delta, mergeSeries, startOfDay, startOfMonth, type Unit } from './time-buckets';

const DAY = 86_400_000;
const SOLD = ['CONFIRMED', 'COMPLETED'] as const;

type Table = 'bookings' | 'lodging_bookings' | 'business_invoices' | 'users' | 'support_tickets' | 'payments' | 'lodging_payments';

interface Bucketed {
  table: Table;
  dateCol: string;
  value: string;
  where: Prisma.Sql;
}

/** Movimiento de dinero mostrado en las tablas de "historial de pagos". */
export interface MoneyRow {
  id: string;
  kind: 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA';
  code: string;
  title: string;
  who: string;
  at: string;
  status: string;
  amountCop: number;
  method: string | null;
}

/**
 * Indicadores de los paneles por rol. Todo sale de datos persistidos (nada se inventa en la UI);
 * los periodos se calculan en hora de Colombia.
 */
@Injectable()
export class DashboardsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Suma/conteo por cubeta de tiempo. Tabla, columna y expresión son constantes del código. */
  private async bucket(unit: Unit, keys: string[], q: Bucketed): Promise<Map<string, number>> {
    const since = bucketStart(keys[0]!);
    const rows = await this.prisma.$queryRaw<Array<{ k: string; v: number }>>(Prisma.sql`
      SELECT to_char(date_trunc(${unit}::text, ${Prisma.raw(q.dateCol)} AT TIME ZONE 'America/Bogota'), 'YYYY-MM-DD') AS k,
             COALESCE(${Prisma.raw(q.value)}, 0)::float8 AS v
      FROM ${Prisma.raw(q.table)}
      WHERE ${Prisma.raw(q.dateCol)} >= ${since} AND ${q.where}
      GROUP BY 1`);
    return new Map(rows.map((r) => [r.k, Number(r.v)]));
  }

  /** Series mensual (12), semanal (12) y diaria (30) de varias métricas a la vez. */
  private async series(defs: Record<string, Bucketed>) {
    const out = {} as Record<'monthly' | 'weekly' | 'daily', ReturnType<typeof mergeSeries>>;
    const plan: Array<[keyof typeof out, Unit, number]> = [['monthly', 'month', 12], ['weekly', 'week', 12], ['daily', 'day', 30]];
    await Promise.all(
      plan.map(async ([name, unit, n]) => {
        const keys = bucketKeys(unit, n);
        const entries = await Promise.all(Object.entries(defs).map(async ([k, d]) => [k, await this.bucket(unit, keys, d)] as const));
        out[name] = mergeSeries(unit, keys, Object.fromEntries(entries));
      }),
    );
    return out;
  }

  private windows() {
    const now = Date.now();
    return { now: new Date(now), d30: new Date(now - 30 * DAY), d60: new Date(now - 60 * DAY), d90: new Date(now - 90 * DAY), today: new Date(startOfDay(now)), month: new Date(startOfMonth(now)), year: new Date(startOfMonth(now, 11)) };
  }

  // ======================================================================== ADMIN
  async admin() {
    const w = this.windows();
    const sold = { status: { in: [...SOLD] } };
    const range = (from: Date, to: Date) => ({ gte: from, lt: to });
    const [
      exp30, expPrev, lod30, lodPrev, subs30, subsPrev, users30, usersPrev, activeBiz, pays30, paysOk30, lpays30, lpaysOk30,
      bizByStatus, usersByRole, queues, payoutsDue, overdue, topSvc, destRows, recent,
    ] = await Promise.all([
      this.prisma.booking.aggregate({ where: { ...sold, confirmedAt: range(w.d30, w.now) }, _sum: { totalCop: true, commissionCop: true }, _count: true }),
      this.prisma.booking.aggregate({ where: { ...sold, confirmedAt: range(w.d60, w.d30) }, _sum: { totalCop: true, commissionCop: true }, _count: true }),
      this.prisma.lodgingBooking.aggregate({ where: { ...sold, confirmedAt: range(w.d30, w.now) }, _sum: { totalCop: true, nights: true }, _count: true }),
      this.prisma.lodgingBooking.aggregate({ where: { ...sold, confirmedAt: range(w.d60, w.d30) }, _sum: { totalCop: true }, _count: true }),
      this.prisma.businessInvoice.aggregate({ where: { status: 'PAID', paidAt: range(w.d30, w.now) }, _sum: { amountCop: true } }),
      this.prisma.businessInvoice.aggregate({ where: { status: 'PAID', paidAt: range(w.d60, w.d30) }, _sum: { amountCop: true } }),
      this.prisma.user.count({ where: { createdAt: range(w.d30, w.now) } }),
      this.prisma.user.count({ where: { createdAt: range(w.d60, w.d30) } }),
      this.prisma.business.findMany({ where: { status: 'ACTIVE' }, select: { plan: { select: { priceCop: true, name: true } } } }),
      this.prisma.payment.count({ where: { createdAt: { gte: w.d30 } } }),
      this.prisma.payment.count({ where: { createdAt: { gte: w.d30 }, status: 'APPROVED' } }),
      this.prisma.lodgingPayment.count({ where: { createdAt: { gte: w.d30 } } }),
      this.prisma.lodgingPayment.count({ where: { createdAt: { gte: w.d30 }, status: 'APPROVED' } }),
      this.prisma.business.groupBy({ by: ['status'], _count: true }),
      this.prisma.user.groupBy({ by: ['role'], _count: true }),
      this.queues(),
      this.prisma.lodgingBooking.aggregate({ where: { payoutStatus: 'PENDING', checkOut: { lte: w.today } }, _sum: { totalCop: true }, _count: true }),
      this.prisma.businessInvoice.aggregate({ where: { status: 'OVERDUE' }, _sum: { amountCop: true }, _count: true }),
      this.prisma.booking.groupBy({ by: ['serviceId', 'serviceTitle'], where: { ...sold, confirmedAt: { gte: w.d90 } }, _sum: { totalCop: true, participantsCount: true }, _count: true, orderBy: { _sum: { totalCop: 'desc' } }, take: 5 }),
      this.prisma.$queryRaw<Array<{ name: string; exp: number; lod: number }>>`
        SELECT d.name,
          COALESCE((SELECT SUM(b.total_cop) FROM bookings b JOIN tourism_services s ON s.id = b.service_id
                    WHERE s.destination_id = d.id AND b.status::text IN ('CONFIRMED','COMPLETED') AND b.confirmed_at >= ${w.d90}), 0)::float8 AS exp,
          COALESCE((SELECT SUM(l.total_cop) FROM lodging_bookings l JOIN businesses z ON z.id = l.business_id
                    WHERE z.destination_id = d.id AND l.status::text IN ('CONFIRMED','COMPLETED') AND l.confirmed_at >= ${w.d90}), 0)::float8 AS lod
        FROM destinations d`,
      this.recentMoney({}, 8),
    ]);
    const mrr = activeBiz.reduce((a, b) => a + b.plan.priceCop, 0);
    const gmv = (exp30._sum.totalCop ?? 0) + (lod30._sum.totalCop ?? 0);
    const gmvPrev = (expPrev._sum.totalCop ?? 0) + (lodPrev._sum.totalCop ?? 0);
    const revenue = (exp30._sum.commissionCop ?? 0) + (subs30._sum.amountCop ?? 0);
    const revenuePrev = (expPrev._sum.commissionCop ?? 0) + (subsPrev._sum.amountCop ?? 0);
    const attempts = pays30 + lpays30;
    const planMix = new Map<string, { count: number; mrr: number }>();
    for (const b of activeBiz) {
      const cur = planMix.get(b.plan.name) ?? { count: 0, mrr: 0 };
      planMix.set(b.plan.name, { count: cur.count + 1, mrr: cur.mrr + b.plan.priceCop });
    }
    const sold$ = Prisma.sql`status::text IN ('CONFIRMED','COMPLETED')`;
    const series = await this.series({
      experiencias: { table: 'bookings', dateCol: 'confirmed_at', value: 'SUM(total_cop)', where: sold$ },
      hospedaje: { table: 'lodging_bookings', dateCol: 'confirmed_at', value: 'SUM(total_cop)', where: sold$ },
      comision: { table: 'bookings', dateCol: 'confirmed_at', value: 'SUM(commission_cop)', where: sold$ },
      cuotas: { table: 'business_invoices', dateCol: 'paid_at', value: 'SUM(amount_cop)', where: Prisma.sql`status::text = 'PAID'` },
      usuarios: { table: 'users', dateCol: 'created_at', value: 'COUNT(*)', where: Prisma.sql`TRUE` },
    });
    return {
      kpis: {
        gmvCop30d: gmv, gmvDelta: delta(gmv, gmvPrev),
        revenueCop30d: revenue, revenueDelta: delta(revenue, revenuePrev),
        commissionCop30d: exp30._sum.commissionCop ?? 0, subscriptionsCop30d: subs30._sum.amountCop ?? 0,
        bookings30d: exp30._count + lod30._count, bookingsDelta: delta(exp30._count + lod30._count, expPrev._count + lodPrev._count),
        experienceBookings30d: exp30._count, lodgingBookings30d: lod30._count, nightsSold30d: lod30._sum.nights ?? 0,
        newUsers30d: users30, newUsersDelta: delta(users30, usersPrev),
        mrrCop: mrr, activeBusinesses: activeBiz.length,
        paymentApprovalRate30d: attempts ? Math.round(((paysOk30 + lpaysOk30) / attempts) * 1000) / 10 : null, paymentAttempts30d: attempts,
        lodgingPayoutsDueCop: payoutsDue._sum.totalCop ?? 0, lodgingPayoutsDue: payoutsDue._count,
        overdueInvoices: overdue._count, overdueInvoicesCop: overdue._sum.amountCop ?? 0,
      },
      series,
      queues,
      planMix: [...planMix.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.mrr - a.mrr),
      businessesByStatus: Object.fromEntries(bizByStatus.map((b) => [b.status, b._count])),
      usersByRole: Object.fromEntries(usersByRole.map((u) => [u.role, u._count])),
      topServices: topSvc.map((s) => ({ id: s.serviceId, title: s.serviceTitle, revenueCop: s._sum.totalCop ?? 0, bookings: s._count, travelers: s._sum.participantsCount ?? 0 })),
      topDestinations: destRows.map((d) => ({ name: d.name, experiencesCop: Number(d.exp), lodgingCop: Number(d.lod), totalCop: Number(d.exp) + Number(d.lod) })).sort((a, b) => b.totalCop - a.totalCop),
      recentPayments: recent,
    };
  }

  private async queues() {
    const [applications, servicesInReview, bookingsAttention, refunds, tickets, verificationDocs, reports, businessesInReview, lodgingRefunds] = await Promise.all([
      this.prisma.providerApplication.count({ where: { status: 'PENDING' } }),
      this.prisma.tourismService.count({ where: { status: 'IN_REVIEW' } }),
      this.prisma.booking.count({ where: { needsAttention: true } }),
      this.prisma.refund.count({ where: { status: 'REQUESTED' } }),
      this.prisma.supportTicket.count({ where: { status: { not: 'CLOSED' } } }),
      this.prisma.businessVerificationDoc.count({ where: { status: 'PENDING' } }),
      this.prisma.businessReport.count({ where: { status: 'OPEN' } }),
      this.prisma.business.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.lodgingBooking.count({ where: { refundStatus: 'REQUESTED' } }),
    ]);
    return { applications, servicesInReview, bookingsAttention, refunds, tickets, verificationDocs, reports, businessesInReview, lodgingRefunds };
  }

  /** Últimos pagos aprobados (experiencias, hospedaje y cuotas), opcionalmente filtrados. */
  private async recentMoney(f: { userId?: string; providerId?: string; ownerId?: string; includeInvoices?: boolean; statuses?: Array<'APPROVED' | 'DECLINED' | 'PENDING'> }, take: number): Promise<MoneyRow[]> {
    const statuses = f.statuses ?? ['APPROVED'];
    const wantExp = !f.ownerId;
    const wantLod = !f.providerId;
    const wantInv = f.includeInvoices ?? (!f.userId && !f.providerId);
    const [exp, lod, inv] = await Promise.all([
      wantExp
        ? this.prisma.payment.findMany({
            where: { status: { in: statuses }, booking: { userId: f.userId, providerId: f.providerId } },
            orderBy: { createdAt: 'desc' }, take,
            select: { id: true, status: true, approvedAt: true, createdAt: true, amountInCents: true, paymentMethodType: true, booking: { select: { code: true, serviceTitle: true, user: { select: { fullName: true } } } } },
          })
        : [],
      wantLod
        ? this.prisma.lodgingPayment.findMany({
            where: { status: { in: statuses }, booking: { userId: f.userId, business: f.ownerId ? { ownerId: f.ownerId } : undefined } },
            orderBy: { createdAt: 'desc' }, take,
            select: { id: true, status: true, approvedAt: true, createdAt: true, amountInCents: true, paymentMethodType: true, booking: { select: { code: true, businessName: true, roomName: true, user: { select: { fullName: true } } } } },
          })
        : [],
      wantInv
        ? this.prisma.businessInvoice.findMany({
            where: { status: 'PAID', business: f.ownerId ? { ownerId: f.ownerId } : undefined },
            orderBy: { paidAt: 'desc' }, take,
            select: { id: true, code: true, status: true, paidAt: true, amountCop: true, paymentMethod: true, business: { select: { name: true } }, plan: { select: { name: true } } },
          })
        : [],
    ]);
    const rows: MoneyRow[] = [
      ...exp.map((p) => ({ id: p.id, kind: 'EXPERIENCIA' as const, code: p.booking.code, title: p.booking.serviceTitle, who: p.booking.user.fullName, at: (p.approvedAt ?? p.createdAt).toISOString(), status: p.status, amountCop: Number(p.amountInCents / 100n), method: p.paymentMethodType })),
      ...lod.map((p) => ({ id: p.id, kind: 'HOSPEDAJE' as const, code: p.booking.code, title: `${p.booking.businessName} · ${p.booking.roomName}`, who: p.booking.user.fullName, at: (p.approvedAt ?? p.createdAt).toISOString(), status: p.status, amountCop: Number(p.amountInCents / 100n), method: p.paymentMethodType })),
      ...inv.map((i) => ({ id: i.id, kind: 'CUOTA' as const, code: i.code, title: `Plan ${i.plan.name}`, who: i.business.name, at: (i.paidAt ?? new Date()).toISOString(), status: 'APPROVED', amountCop: i.amountCop, method: i.paymentMethod })),
    ];
    return rows.sort((a, b) => b.at.localeCompare(a.at)).slice(0, take);
  }

  // ======================================================================== SOPORTE
  async support() {
    const w = this.windows();
    const [byStatus, byType, oldest, closed90, queues, tickets, reports, attention, docs, reviews7, bizReviews7] = await Promise.all([
      this.prisma.supportTicket.groupBy({ by: ['status'], _count: true }),
      this.prisma.supportTicket.groupBy({ by: ['type'], where: { status: { not: 'CLOSED' } }, _count: true }),
      this.prisma.supportTicket.findFirst({ where: { status: { not: 'CLOSED' } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
      this.prisma.supportTicket.findMany({ where: { status: 'CLOSED', closedAt: { gte: w.d90 } }, select: { createdAt: true, closedAt: true } }),
      this.queues(),
      this.prisma.supportTicket.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'asc' }], take: 8, select: { id: true, radicado: true, fullName: true, type: true, subject: true, status: true, createdAt: true } }),
      this.prisma.businessReport.findMany({ where: { status: 'OPEN' }, orderBy: { createdAt: 'asc' }, take: 5, select: { id: true, reason: true, details: true, createdAt: true, business: { select: { name: true, slug: true } } } }),
      this.prisma.booking.findMany({ where: { needsAttention: true }, orderBy: { startsAt: 'asc' }, take: 5, select: { id: true, code: true, serviceTitle: true, startsAt: true, status: true, user: { select: { fullName: true } } } }),
      this.prisma.businessVerificationDoc.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, take: 5, select: { id: true, type: true, createdAt: true, business: { select: { id: true, name: true } } } }),
      this.prisma.review.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * DAY) } } }),
      this.prisma.businessReview.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * DAY) } } }),
    ]);
    const hours = closed90.filter((t) => t.closedAt).map((t) => (t.closedAt!.getTime() - t.createdAt.getTime()) / 3_600_000).sort((a, b) => a - b);
    const series = await this.series({
      recibidas: { table: 'support_tickets', dateCol: 'created_at', value: 'COUNT(*)', where: Prisma.sql`TRUE` },
      cerradas: { table: 'support_tickets', dateCol: 'closed_at', value: 'COUNT(*)', where: Prisma.sql`closed_at IS NOT NULL` },
    });
    const count = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
    return {
      kpis: {
        open: count('OPEN'), inProgress: count('IN_PROGRESS'), closed: count('CLOSED'),
        oldestOpenHours: oldest ? Math.round((Date.now() - oldest.createdAt.getTime()) / 3_600_000) : null,
        medianResolutionHours: hours.length ? Math.round(hours[Math.floor(hours.length / 2)]!) : null,
        closed90d: hours.length, reviews7d: reviews7 + bizReviews7,
      },
      openByType: Object.fromEntries(byType.map((t) => [t.type, t._count])),
      queues, series,
      tickets: tickets.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
      reports: reports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      attention: attention.map((b) => ({ id: b.id, code: b.code, serviceTitle: b.serviceTitle, startsAt: b.startsAt.toISOString(), status: b.status, traveler: b.user.fullName })),
      verificationDocs: docs.map((d) => ({ id: d.id, type: d.type, createdAt: d.createdAt.toISOString(), business: d.business })),
    };
  }

  // ======================================================================== PROVEEDOR
  async provider(userId: string) {
    const p = await this.prisma.providerProfile.findUnique({ where: { userId }, select: { id: true, businessName: true, slug: true, status: true, rntVerifiedAt: true } });
    if (!p) throw new NotFoundException('Perfil de proveedor no encontrado');
    const w = this.windows();
    const sold = { providerId: p.id, status: { in: [...SOLD] } };
    const [cur, prev, upcoming, upcomingAgg, slots, rating, dist, reviews, top, svcStatus, unsettled, settlements, paidOut] = await Promise.all([
      this.prisma.booking.aggregate({ where: { ...sold, confirmedAt: { gte: w.d30 } }, _sum: { subtotalCop: true, providerNetCop: true, participantsCount: true }, _count: true }),
      this.prisma.booking.aggregate({ where: { ...sold, confirmedAt: { gte: w.d60, lt: w.d30 } }, _sum: { subtotalCop: true, providerNetCop: true, participantsCount: true }, _count: true }),
      this.prisma.booking.findMany({ where: { providerId: p.id, status: 'CONFIRMED', startsAt: { gte: w.now } }, orderBy: { startsAt: 'asc' }, take: 6, select: { id: true, code: true, serviceTitle: true, startsAt: true, participantsCount: true, totalCop: true, status: true, user: { select: { fullName: true } } } }),
      this.prisma.booking.aggregate({ where: { providerId: p.id, status: 'CONFIRMED', startsAt: { gte: w.now } }, _sum: { participantsCount: true }, _count: true }),
      this.prisma.serviceAvailability.aggregate({ where: { service: { providerId: p.id, status: 'PUBLISHED' }, status: 'OPEN', startsAt: { gte: w.now, lt: new Date(Date.now() + 30 * DAY) } }, _sum: { capacity: true, reservedCount: true } }),
      this.prisma.review.aggregate({ where: { service: { providerId: p.id }, status: 'PUBLISHED' }, _avg: { rating: true }, _count: true }),
      this.prisma.review.groupBy({ by: ['rating'], where: { service: { providerId: p.id }, status: 'PUBLISHED' }, _count: true }),
      this.prisma.review.findMany({ where: { service: { providerId: p.id }, status: 'PUBLISHED' }, orderBy: { createdAt: 'desc' }, take: 3, select: { id: true, rating: true, comment: true, createdAt: true, user: { select: { fullName: true } }, service: { select: { title: true } } } }),
      this.prisma.booking.groupBy({ by: ['serviceId', 'serviceTitle'], where: { ...sold, confirmedAt: { gte: w.d90 } }, _sum: { providerNetCop: true, participantsCount: true }, _count: true, orderBy: { _sum: { providerNetCop: 'desc' } }, take: 5 }),
      this.prisma.tourismService.groupBy({ by: ['status'], where: { providerId: p.id }, _count: true }),
      this.prisma.ledgerEntry.aggregate({ where: { providerId: p.id, settlementId: null }, _sum: { amountCop: true } }),
      this.prisma.providerSettlement.findMany({ where: { providerId: p.id }, orderBy: { periodEnd: 'desc' }, take: 5, select: { id: true, periodEnd: true, grossCop: true, commissionCop: true, netCop: true, status: true, paidAt: true, payoutReference: true } }),
      this.prisma.ledgerEntry.aggregate({ where: { providerId: p.id, type: 'PAYOUT', createdAt: { gte: w.year } }, _sum: { amountCop: true } }),
    ]);
    const svcRatings = top.length
      ? await this.prisma.review.groupBy({ by: ['serviceId'], where: { serviceId: { in: top.map((t) => t.serviceId) }, status: 'PUBLISHED' }, _avg: { rating: true }, _count: true })
      : [];
    const pid = Prisma.sql`provider_id = ${p.id}::uuid AND status::text IN ('CONFIRMED','COMPLETED')`;
    const series = await this.series({
      ventas: { table: 'bookings', dateCol: 'confirmed_at', value: 'SUM(subtotal_cop)', where: pid },
      neto: { table: 'bookings', dateCol: 'confirmed_at', value: 'SUM(provider_net_cop)', where: pid },
      viajeros: { table: 'bookings', dateCol: 'confirmed_at', value: 'SUM(participants_count)', where: pid },
    });
    const cap = slots._sum.capacity ?? 0;
    return {
      provider: { businessName: p.businessName, slug: p.slug, status: p.status, rntVerified: !!p.rntVerifiedAt },
      kpis: {
        netCop30d: cur._sum.providerNetCop ?? 0, netDelta: delta(cur._sum.providerNetCop ?? 0, prev._sum.providerNetCop ?? 0),
        grossCop30d: cur._sum.subtotalCop ?? 0, grossDelta: delta(cur._sum.subtotalCop ?? 0, prev._sum.subtotalCop ?? 0),
        bookings30d: cur._count, bookingsDelta: delta(cur._count, prev._count),
        travelers30d: cur._sum.participantsCount ?? 0, travelersDelta: delta(cur._sum.participantsCount ?? 0, prev._sum.participantsCount ?? 0),
        upcomingBookings: upcomingAgg._count, upcomingTravelers: upcomingAgg._sum.participantsCount ?? 0,
        occupancy30d: cap ? Math.round(((slots._sum.reservedCount ?? 0) / cap) * 1000) / 10 : null, seatsOpen30d: cap - (slots._sum.reservedCount ?? 0),
        ratingAvg: rating._avg.rating ? Math.round(rating._avg.rating * 10) / 10 : null, ratingCount: rating._count,
        pendingSettlementCop: unsettled._sum.amountCop ?? 0, paidOutCop12m: -(paidOut._sum.amountCop ?? 0),
      },
      series,
      ratingDistribution: [5, 4, 3, 2, 1].map((r) => ({ rating: r, count: dist.find((d) => d.rating === r)?._count ?? 0 })),
      upcoming: upcoming.map((b) => ({ id: b.id, code: b.code, serviceTitle: b.serviceTitle, startsAt: b.startsAt.toISOString(), participants: b.participantsCount, totalCop: b.totalCop, status: b.status, traveler: b.user.fullName })),
      topServices: top.map((t) => {
        const r = svcRatings.find((x) => x.serviceId === t.serviceId);
        return { id: t.serviceId, title: t.serviceTitle, netCop: t._sum.providerNetCop ?? 0, bookings: t._count, travelers: t._sum.participantsCount ?? 0, rating: r?._avg.rating ? Math.round(r._avg.rating * 10) / 10 : null };
      }),
      reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt.toISOString(), author: r.user.fullName, service: r.service.title })),
      servicesByStatus: Object.fromEntries(svcStatus.map((s) => [s.status, s._count])),
      settlements: settlements.map((s) => ({ ...s, periodEnd: s.periodEnd.toISOString(), paidAt: s.paidAt?.toISOString() ?? null })),
      recentPayments: await this.recentMoney({ providerId: p.id }, 8),
    };
  }

  // ======================================================================== DUEÑO DE NEGOCIO
  async business(userId: string) {
    const w = this.windows();
    const businesses = await this.prisma.business.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true, name: true, slug: true, status: true, paidThrough: true, ratingAvg: true, ratingCount: true, verifiedAt: true, responseRate: true, responseMinutes: true,
        plan: { select: { name: true, priceCop: true } }, category: { select: { name: true, supportsLodging: true } }, destination: { select: { name: true } },
        _count: { select: { favorites: true, rooms: true } },
      },
    });
    const ids = businesses.map((b) => b.id);
    const inBiz = { businessId: { in: ids } };
    const sold = { ...inBiz, status: { in: [...SOLD] } };
    const in30 = new Date(Date.now() + 30 * DAY);
    const [cur, prev, upcoming, upcomingCount, pendingPayout, received, rooms, nightsBooked, nextInvoice, invoices, reviews, unread, convs] = await Promise.all([
      this.prisma.lodgingBooking.aggregate({ where: { ...sold, confirmedAt: { gte: w.d30 } }, _sum: { totalCop: true, nights: true }, _count: true }),
      this.prisma.lodgingBooking.aggregate({ where: { ...sold, confirmedAt: { gte: w.d60, lt: w.d30 } }, _sum: { totalCop: true, nights: true }, _count: true }),
      this.prisma.lodgingBooking.findMany({ where: { ...inBiz, status: 'CONFIRMED', checkIn: { gte: w.today } }, orderBy: { checkIn: 'asc' }, take: 6, select: { id: true, code: true, businessName: true, roomName: true, checkIn: true, checkOut: true, nights: true, guests: true, totalCop: true, user: { select: { fullName: true } } } }),
      this.prisma.lodgingBooking.count({ where: { ...inBiz, status: 'CONFIRMED', checkIn: { gte: w.today } } }),
      this.prisma.lodgingBooking.aggregate({ where: { ...inBiz, payoutStatus: 'PENDING' }, _sum: { totalCop: true }, _count: true }),
      this.prisma.lodgingBooking.aggregate({ where: { ...inBiz, payoutStatus: 'PAID', payoutPaidAt: { gte: w.year } }, _sum: { payoutCop: true } }),
      this.prisma.lodgingRoom.aggregate({ where: { ...inBiz, isActive: true }, _sum: { units: true } }),
      this.prisma.lodgingNight.aggregate({ where: { room: inBiz, date: { gte: w.today, lt: in30 } }, _sum: { reservedUnits: true } }),
      this.prisma.businessInvoice.findFirst({ where: { ...inBiz, status: { in: ['PENDING', 'OVERDUE'] } }, orderBy: { dueAt: 'asc' }, select: { id: true, code: true, amountCop: true, dueAt: true, status: true, business: { select: { name: true } } } }),
      this.prisma.businessInvoice.findMany({ where: inBiz, orderBy: { periodStart: 'desc' }, take: 8, select: { id: true, code: true, amountCop: true, status: true, periodStart: true, periodEnd: true, paidAt: true, dueAt: true, business: { select: { name: true } }, plan: { select: { name: true } } } }),
      this.prisma.businessReview.findMany({ where: { ...inBiz, status: 'PUBLISHED' }, orderBy: { createdAt: 'desc' }, take: 4, select: { id: true, rating: true, comment: true, createdAt: true, user: { select: { fullName: true } }, business: { select: { name: true } } } }),
      this.prisma.$queryRaw<Array<{ n: bigint }>>`
        SELECT count(*) AS n FROM business_conversations c JOIN businesses b ON b.id = c.business_id
        WHERE b.owner_id = ${userId}::uuid AND c.last_message_preview <> '' AND (c.owner_read_at IS NULL OR c.owner_read_at < c.last_message_at)`,
      this.prisma.businessConversation.count({ where: inBiz }),
    ]);
    const lid = Prisma.sql`business_id IN (SELECT id FROM businesses WHERE owner_id = ${userId}::uuid) AND status::text IN ('CONFIRMED','COMPLETED')`;
    const series = await this.series({
      hospedaje: { table: 'lodging_bookings', dateCol: 'confirmed_at', value: 'SUM(total_cop)', where: lid },
      noches: { table: 'lodging_bookings', dateCol: 'confirmed_at', value: 'SUM(nights)', where: lid },
      cuotas: { table: 'business_invoices', dateCol: 'paid_at', value: 'SUM(amount_cop)', where: Prisma.sql`status::text = 'PAID' AND business_id IN (SELECT id FROM businesses WHERE owner_id = ${userId}::uuid)` },
    });
    const capacity = (rooms._sum.units ?? 0) * 30;
    const rated = businesses.filter((b) => b.ratingCount > 0);
    const ratingCount = rated.reduce((a, b) => a + b.ratingCount, 0);
    return {
      kpis: {
        businesses: businesses.length, active: businesses.filter((b) => b.status === 'ACTIVE').length,
        lodgingCop30d: cur._sum.totalCop ?? 0, lodgingDelta: delta(cur._sum.totalCop ?? 0, prev._sum.totalCop ?? 0),
        nights30d: cur._sum.nights ?? 0, nightsDelta: delta(cur._sum.nights ?? 0, prev._sum.nights ?? 0),
        stays30d: cur._count, upcomingStays: upcomingCount,
        occupancy30d: capacity ? Math.round(((nightsBooked._sum.reservedUnits ?? 0) / capacity) * 1000) / 10 : null,
        pendingPayoutCop: pendingPayout._sum.totalCop ?? 0, pendingPayouts: pendingPayout._count, receivedCop12m: received._sum.payoutCop ?? 0,
        ratingAvg: ratingCount ? Math.round((rated.reduce((a, b) => a + Number(b.ratingAvg) * b.ratingCount, 0) / ratingCount) * 10) / 10 : null, ratingCount,
        favorites: businesses.reduce((a, b) => a + b._count.favorites, 0),
        unreadConversations: Number(unread[0]?.n ?? 0), conversations: convs,
        monthlyFeesCop: businesses.filter((b) => b.status === 'ACTIVE' || b.status === 'SUSPENDED').reduce((a, b) => a + b.plan.priceCop, 0),
        hasLodging: businesses.some((b) => b.category.supportsLodging),
      },
      series,
      businesses: businesses.map((b) => ({
        id: b.id, name: b.name, slug: b.slug, status: b.status, paidThrough: b.paidThrough?.toISOString() ?? null, plan: b.plan, category: b.category.name, destination: b.destination.name,
        ratingAvg: Number(b.ratingAvg), ratingCount: b.ratingCount, verified: !!b.verifiedAt, favorites: b._count.favorites, rooms: b._count.rooms, responseRate: b.responseRate, responseMinutes: b.responseMinutes,
      })),
      nextInvoice: nextInvoice ? { ...nextInvoice, dueAt: nextInvoice.dueAt.toISOString(), business: nextInvoice.business.name } : null,
      invoices: invoices.map((i) => ({ id: i.id, code: i.code, amountCop: i.amountCop, status: i.status, periodStart: i.periodStart.toISOString(), periodEnd: i.periodEnd.toISOString(), paidAt: i.paidAt?.toISOString() ?? null, dueAt: i.dueAt.toISOString(), business: i.business.name, plan: i.plan.name })),
      upcoming: upcoming.map((u) => ({ id: u.id, code: u.code, businessName: u.businessName, roomName: u.roomName, checkIn: u.checkIn.toISOString().slice(0, 10), checkOut: u.checkOut.toISOString().slice(0, 10), nights: u.nights, guests: u.guests, totalCop: u.totalCop, guest: u.user.fullName })),
      reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt.toISOString(), author: r.user.fullName, business: r.business.name })),
    };
  }

  // ======================================================================== VIAJERO
  async traveler(userId: string) {
    const w = this.windows();
    const [bookings, stays, favServices, favBusinesses, reviewsWritten, unread, spentExp, spentLod] = await Promise.all([
      this.prisma.booking.findMany({
        where: { userId },
        orderBy: { startsAt: 'asc' },
        select: {
          id: true, code: true, status: true, startsAt: true, participantsCount: true, totalCop: true, serviceTitle: true, review: { select: { id: true } },
          service: { select: { slug: true, durationMinutes: true, meetingPoint: true, destination: { select: { name: true } }, media: { orderBy: { sortOrder: 'asc' }, take: 1, select: { storageKey: true, alt: true } } } },
        },
      }),
      this.prisma.lodgingBooking.findMany({
        where: { userId },
        orderBy: { checkIn: 'asc' },
        select: { id: true, code: true, status: true, checkIn: true, checkOut: true, nights: true, guests: true, totalCop: true, businessName: true, roomName: true, business: { select: { slug: true, destination: { select: { name: true } } } } },
      }),
      this.prisma.favorite.count({ where: { userId } }),
      this.prisma.businessFavorite.count({ where: { userId } }),
      Promise.all([this.prisma.review.count({ where: { userId } }), this.prisma.businessReview.count({ where: { userId } })]),
      this.prisma.$queryRaw<Array<{ n: bigint }>>`
        SELECT count(*) AS n FROM business_conversations c
        WHERE c.traveler_id = ${userId}::uuid AND c.last_message_preview <> '' AND (c.traveler_read_at IS NULL OR c.traveler_read_at < c.last_message_at)`,
      this.prisma.payment.aggregate({ where: { status: 'APPROVED', approvedAt: { gte: w.year }, booking: { userId } }, _sum: { amountInCents: true } }),
      this.prisma.lodgingPayment.aggregate({ where: { status: 'APPROVED', approvedAt: { gte: w.year }, booking: { userId } }, _sum: { amountInCents: true } }),
    ]);
    const now = Date.now();
    const todayKey = new Date(startOfDay(now)).toISOString().slice(0, 10);
    const upcomingExp = bookings.filter((b) => (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && b.startsAt.getTime() > now);
    const upcomingStays = stays.filter((s) => s.status === 'CONFIRMED' && s.checkIn.toISOString().slice(0, 10) >= todayKey);
    const timeline = [
      ...upcomingExp.map((b) => ({
        kind: 'EXPERIENCIA' as const, id: b.id, code: b.code, title: b.serviceTitle, at: b.startsAt.toISOString(), status: b.status, destination: b.service.destination.name,
        detail: `${b.participantsCount} ${b.participantsCount === 1 ? 'persona' : 'personas'}`, totalCop: b.totalCop, href: `/cuenta/reservas`,
        image: b.service.media[0] ? { url: mediaUrl(b.service.media[0].storageKey), alt: b.service.media[0].alt } : null, meetingPoint: b.service.meetingPoint,
      })),
      ...upcomingStays.map((s) => ({
        kind: 'HOSPEDAJE' as const, id: s.id, code: s.code, title: s.businessName, at: `${s.checkIn.toISOString().slice(0, 10)}T15:00:00-05:00`, status: s.status, destination: s.business.destination.name,
        detail: `${s.roomName} · ${s.nights} ${s.nights === 1 ? 'noche' : 'noches'}`, totalCop: s.totalCop, href: `/cuenta/hospedajes`, image: null, meetingPoint: null,
      })),
    ].sort((a, b) => a.at.localeCompare(b.at));
    const completed = bookings.filter((b) => b.status === 'COMPLETED');
    const staysDone = stays.filter((s) => s.status === 'COMPLETED' || (s.status === 'CONFIRMED' && s.checkOut.toISOString().slice(0, 10) <= todayKey));
    const places = new Set([...completed.map((b) => b.service.destination.name), ...staysDone.map((s) => s.business.destination.name)]);
    const booked = new Set(bookings.map((b) => b.service.slug));
    const popular = await this.prisma.tourismService.findMany({
      where: { status: 'PUBLISHED', slug: { notIn: [...booked] } },
      orderBy: { bookings: { _count: 'desc' } },
      take: 3,
      select: { slug: true, title: true, priceCop: true, durationMinutes: true, destination: { select: { name: true } }, media: { orderBy: { sortOrder: 'asc' }, take: 1, select: { storageKey: true, alt: true } } },
    });
    const uid = Prisma.sql`status::text = 'APPROVED' AND booking_id IN (SELECT id FROM bookings WHERE user_id = ${userId}::uuid)`;
    const lid = Prisma.sql`status::text = 'APPROVED' AND booking_id IN (SELECT id FROM lodging_bookings WHERE user_id = ${userId}::uuid)`;
    const series = await this.series({
      experiencias: { table: 'payments', dateCol: 'approved_at', value: 'SUM(amount_in_cents) / 100', where: uid },
      hospedaje: { table: 'lodging_payments', dateCol: 'approved_at', value: 'SUM(amount_in_cents) / 100', where: lid },
    });
    return {
      kpis: {
        upcoming: timeline.length,
        spentCop12m: Number(((spentExp._sum.amountInCents ?? 0n) + (spentLod._sum.amountInCents ?? 0n)) / 100n),
        experiencesDone: completed.length, travelersHosted: completed.reduce((a, b) => a + b.participantsCount, 0),
        nightsStayed: staysDone.reduce((a, s) => a + s.nights, 0), placesVisited: places.size, places: [...places],
        favorites: favServices + favBusinesses, reviewsWritten: reviewsWritten[0] + reviewsWritten[1], unreadMessages: Number(unread[0]?.n ?? 0),
        pendingPayments: bookings.filter((b) => b.status === 'PENDING_PAYMENT' && b.startsAt.getTime() > now).length,
      },
      series,
      next: timeline[0] ?? null,
      timeline: timeline.slice(0, 6),
      toReview: completed.filter((b) => !b.review).slice(-3).reverse().map((b) => ({ id: b.id, code: b.code, title: b.serviceTitle, startsAt: b.startsAt.toISOString(), destination: b.service.destination.name })),
      payments: await this.recentMoney({ userId, statuses: ['APPROVED', 'DECLINED', 'PENDING'] }, 8),
      suggestions: popular.map((s) => ({ slug: s.slug, title: s.title, priceCop: s.priceCop, durationMinutes: s.durationMinutes, destination: s.destination.name, image: s.media[0] ? { url: mediaUrl(s.media[0].storageKey), alt: s.media[0].alt } : null })),
    };
  }
}
