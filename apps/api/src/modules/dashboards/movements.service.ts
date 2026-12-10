import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';

/** Filtros del módulo «Pagos»: tipo, municipio, estado, rango de fechas y texto. */
export const movementsQuerySchema = z.object({
  tipo: z.enum(['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA', 'REEMBOLSO']).optional(),
  municipio: z.string().trim().max(60).optional(),
  estado: z.enum(['APROBADO', 'PENDIENTE', 'RECHAZADO', 'ANULADO']).optional(),
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  q: z.string().trim().max(80).optional(),
  vista: z.enum(['compras', 'ventas']).optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
});
export type MovementsQuery = z.output<typeof movementsQuerySchema>;

export type MovementKind = 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA' | 'REEMBOLSO';
export type MovementState = 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' | 'ANULADO';

export interface Movement {
  id: string;
  kind: MovementKind;
  code: string;
  title: string;
  who: string;
  at: string;
  state: MovementState;
  amountCop: number;
  method: string | null;
  destination: { slug: string; name: string } | null;
}

/** Quién mira: la administración ve todo; los demás, solo lo suyo. */
export type MovementScope =
  | { kind: 'admin' }
  | { kind: 'traveler'; userId: string }
  | { kind: 'owner'; userId: string }
  | { kind: 'provider'; providerId: string };

const PAGE = 25;
/** Máximo de filas que se leen por fuente antes de unir y paginar (suficiente para el panel). */
const CAP = 600;

const PAY_STATE: Record<string, MovementState> = {
  APPROVED: 'APROBADO', CREATED: 'PENDIENTE', PENDING: 'PENDIENTE', DECLINED: 'RECHAZADO', ERROR: 'RECHAZADO', VOIDED: 'ANULADO',
};
const PAY_FROM_STATE: Record<MovementState, string[]> = {
  APROBADO: ['APPROVED'], PENDIENTE: ['CREATED', 'PENDING'], RECHAZADO: ['DECLINED', 'ERROR'], ANULADO: ['VOIDED'],
};
const INV_STATE: Record<string, MovementState> = { PAID: 'APROBADO', PENDING: 'PENDIENTE', OVERDUE: 'PENDIENTE', VOID: 'ANULADO' };
const INV_FROM_STATE: Record<MovementState, string[]> = { APROBADO: ['PAID'], PENDIENTE: ['PENDING', 'OVERDUE'], RECHAZADO: [], ANULADO: ['VOID'] };
const REF_STATE: Record<string, MovementState> = { REQUESTED: 'PENDIENTE', PROCESSED: 'APROBADO', FAILED: 'RECHAZADO' };

@Injectable()
export class MovementsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(scope: MovementScope, q: MovementsQuery) {
    const at = this.range(q);
    const dest = q.municipio ? { slug: q.municipio } : undefined;
    const ventas = q.vista === 'ventas';
    const want = (k: MovementKind) => !q.tipo || q.tipo === k;
    const userId = scope.kind === 'traveler' ? scope.userId : undefined;
    const ownerId = scope.kind === 'owner' ? scope.userId : undefined;
    const providerId = scope.kind === 'provider' ? scope.providerId : undefined;
    const text = q.q ? { contains: q.q, mode: 'insensitive' as const } : undefined;
    const payStatus = q.estado ? { in: PAY_FROM_STATE[q.estado] as never[] } : undefined;

    // Qué fuentes ve cada uno.
    const exp = want('EXPERIENCIA') && (scope.kind === 'admin' || scope.kind === 'traveler' || scope.kind === 'provider');
    const lod = want('HOSPEDAJE') && (scope.kind === 'admin' || scope.kind === 'traveler' || (scope.kind === 'owner' && ventas));
    // Las cuotas de plan son pagos del dueño: aparecen en «mis pagos» (vista compras) de la persona.
    const inv = want('CUOTA') && (scope.kind === 'admin' || scope.kind === 'traveler' || (scope.kind === 'owner' && !ventas));
    const invOwner = scope.kind === 'traveler' ? scope.userId : ownerId;
    const ref = want('REEMBOLSO') && (scope.kind === 'admin' || scope.kind === 'traveler' || scope.kind === 'provider');

    const [expRows, lodRows, invRows, refRows] = await Promise.all([
      exp
        ? this.prisma.payment.findMany({
            where: {
              createdAt: at, status: payStatus,
              booking: { userId, providerId, service: dest ? { destination: dest } : undefined, ...(text ? { OR: [{ code: text }, { serviceTitle: text }] } : {}) },
            },
            orderBy: { createdAt: 'desc' }, take: CAP,
            select: {
              id: true, status: true, createdAt: true, approvedAt: true, amountInCents: true, paymentMethodType: true,
              booking: { select: { code: true, serviceTitle: true, user: { select: { fullName: true } }, service: { select: { destination: { select: { slug: true, name: true } } } } } },
            },
          })
        : [],
      lod
        ? this.prisma.lodgingPayment.findMany({
            where: {
              createdAt: at, status: payStatus,
              booking: {
                userId, business: { ownerId, destination: dest },
                ...(text ? { OR: [{ code: text }, { businessName: text }, { roomName: text }] } : {}),
              },
            },
            orderBy: { createdAt: 'desc' }, take: CAP,
            select: {
              id: true, status: true, createdAt: true, approvedAt: true, amountInCents: true, paymentMethodType: true,
              booking: { select: { code: true, businessName: true, roomName: true, user: { select: { fullName: true } }, business: { select: { destination: { select: { slug: true, name: true } } } } } },
            },
          })
        : [],
      inv
        ? this.prisma.businessInvoice.findMany({
            where: {
              createdAt: at, status: q.estado ? { in: INV_FROM_STATE[q.estado] as never[] } : undefined,
              business: { ownerId: invOwner, destination: dest, ...(text ? { name: text } : {}) },
            },
            orderBy: { createdAt: 'desc' }, take: CAP,
            select: {
              id: true, code: true, status: true, createdAt: true, paidAt: true, amountCop: true, paymentMethod: true,
              plan: { select: { name: true } }, business: { select: { name: true, destination: { select: { slug: true, name: true } } } },
            },
          })
        : [],
      ref
        ? this.prisma.refund.findMany({
            where: {
              createdAt: at,
              status: q.estado ? { in: (Object.entries(REF_STATE).filter(([, v]) => v === q.estado).map(([k]) => k)) as never[] } : undefined,
              payment: { booking: { userId, providerId, service: dest ? { destination: dest } : undefined, ...(text ? { OR: [{ code: text }, { serviceTitle: text }] } : {}) } },
            },
            orderBy: { createdAt: 'desc' }, take: CAP,
            select: {
              id: true, status: true, createdAt: true, amountCop: true,
              payment: { select: { booking: { select: { code: true, serviceTitle: true, user: { select: { fullName: true } }, service: { select: { destination: { select: { slug: true, name: true } } } } } } } },
            },
          })
        : [],
    ]);

    const rows: Movement[] = [
      ...expRows.map((p) => ({
        id: p.id, kind: 'EXPERIENCIA' as const, code: p.booking.code, title: p.booking.serviceTitle, who: p.booking.user.fullName,
        at: (p.approvedAt ?? p.createdAt).toISOString(), state: PAY_STATE[p.status] ?? 'PENDIENTE', amountCop: Number(p.amountInCents / 100n),
        method: p.paymentMethodType, destination: p.booking.service.destination,
      })),
      ...lodRows.map((p) => ({
        id: p.id, kind: 'HOSPEDAJE' as const, code: p.booking.code, title: `${p.booking.businessName} · ${p.booking.roomName}`, who: p.booking.user.fullName,
        at: (p.approvedAt ?? p.createdAt).toISOString(), state: PAY_STATE[p.status] ?? 'PENDIENTE', amountCop: Number(p.amountInCents / 100n),
        method: p.paymentMethodType, destination: p.booking.business.destination,
      })),
      ...invRows.map((i) => ({
        id: i.id, kind: 'CUOTA' as const, code: i.code, title: `Plan ${i.plan.name}`, who: i.business.name,
        at: (i.paidAt ?? i.createdAt).toISOString(), state: INV_STATE[i.status] ?? 'PENDIENTE', amountCop: i.amountCop,
        method: i.paymentMethod, destination: i.business.destination,
      })),
      ...refRows.map((r) => ({
        id: r.id, kind: 'REEMBOLSO' as const, code: r.payment.booking.code, title: r.payment.booking.serviceTitle, who: r.payment.booking.user.fullName,
        at: r.createdAt.toISOString(), state: REF_STATE[r.status] ?? 'PENDIENTE', amountCop: -r.amountCop,
        method: null, destination: r.payment.booking.service.destination,
      })),
    ].sort((a, b) => b.at.localeCompare(a.at));

    // Totales sobre todo el resultado filtrado (no solo la página).
    const sum = (f: (m: Movement) => boolean) => rows.filter(f).reduce((s, m) => s + m.amountCop, 0);
    const porMunicipio = new Map<string, { slug: string; name: string; aprobadoCop: number; count: number }>();
    for (const m of rows) {
      if (!m.destination || m.state !== 'APROBADO') continue;
      const cur = porMunicipio.get(m.destination.slug) ?? { ...m.destination, aprobadoCop: 0, count: 0 };
      cur.aprobadoCop += m.amountCop;
      cur.count += 1;
      porMunicipio.set(m.destination.slug, cur);
    }
    const porTipo = (['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA', 'REEMBOLSO'] as const)
      .map((k) => ({ kind: k, aprobadoCop: sum((m) => m.kind === k && m.state === 'APROBADO'), count: rows.filter((m) => m.kind === k).length }))
      .filter((x) => x.count > 0);

    const destinations = await this.prisma.destination.findMany({ select: { slug: true, name: true }, orderBy: { name: 'asc' } });
    return {
      totals: {
        aprobadoCop: sum((m) => m.state === 'APROBADO' && m.kind !== 'REEMBOLSO'),
        pendienteCop: sum((m) => m.state === 'PENDIENTE' && m.kind !== 'REEMBOLSO'),
        reembolsadoCop: -sum((m) => m.kind === 'REEMBOLSO' && m.state === 'APROBADO'),
        count: rows.length,
        truncated: [expRows, lodRows, invRows, refRows].some((r) => r.length >= CAP),
      },
      porMunicipio: [...porMunicipio.values()].sort((a, b) => b.aprobadoCop - a.aprobadoCop),
      porTipo,
      destinations,
      items: rows.slice((q.page - 1) * PAGE, q.page * PAGE),
      page: q.page,
      pages: Math.max(1, Math.ceil(rows.length / PAGE)),
      total: rows.length,
    };
  }

  /** Rango de fechas en hora de Colombia (UTC−5): [desde 00:00, hasta 23:59:59]. */
  private range(q: MovementsQuery): Prisma.DateTimeFilter | undefined {
    if (!q.desde && !q.hasta) return undefined;
    return {
      ...(q.desde ? { gte: new Date(`${q.desde}T00:00:00-05:00`) } : {}),
      ...(q.hasta ? { lte: new Date(`${q.hasta}T23:59:59.999-05:00`) } : {}),
    };
  }
}
