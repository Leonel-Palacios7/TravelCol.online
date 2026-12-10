import { ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';
import type { AuthUser } from '../../common/auth.decorators';

/**
 * Módulo "Pagos": todos los cobros en un solo lugar (experiencias, hospedaje y planes de negocios),
 * con filtros por municipio, tipo, estado y fechas. Cada rol ve solo lo suyo:
 * - admin: todo · proveedor: cobros de sus experiencias · negocio: cobros de sus hoteles y sus cuotas
 * - viajero: lo que pagó (experiencias y hospedaje).
 */
export const ledgerQuerySchema = z
  .object({
    vista: z.enum(['admin', 'proveedor', 'negocio', 'viajero']),
    municipio: z.string().trim().regex(/^[a-z0-9-]{2,60}$/).optional(),
    tipo: z.enum(['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA']).optional(),
    estado: z.enum(['APROBADO', 'PENDIENTE', 'RECHAZADO', 'ANULADO', 'TODOS']).default('APROBADO'),
    desde: z.iso.date().optional(),
    hasta: z.iso.date().optional(),
    q: z.string().trim().max(60).optional(),
    page: z.coerce.number().int().min(1).max(200).default(1),
    pageSize: z.coerce.number().int().min(5).max(100).default(25),
  })
  .strict();
export type LedgerQuery = z.output<typeof ledgerQuerySchema>;

export type Estado = 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' | 'ANULADO';
export interface LedgerRow {
  id: string;
  kind: 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA';
  code: string;
  title: string;
  who: string;
  municipio: { slug: string; name: string };
  at: string;
  estado: Estado;
  amountCop: number;
  method: string | null;
}

const PAGO_A_ESTADO: Record<string, Estado> = { APPROVED: 'APROBADO', CREATED: 'PENDIENTE', PENDING: 'PENDIENTE', DECLINED: 'RECHAZADO', ERROR: 'RECHAZADO', VOIDED: 'ANULADO' };
const ESTADO_A_PAGO: Record<Estado, Array<'APPROVED' | 'CREATED' | 'PENDING' | 'DECLINED' | 'ERROR' | 'VOIDED'>> = {
  APROBADO: ['APPROVED'], PENDIENTE: ['CREATED', 'PENDING'], RECHAZADO: ['DECLINED', 'ERROR'], ANULADO: ['VOIDED'],
};
const CUOTA_A_ESTADO: Record<string, Estado> = { PAID: 'APROBADO', PENDING: 'PENDIENTE', OVERDUE: 'PENDIENTE', VOID: 'ANULADO' };
const ESTADO_A_CUOTA: Record<Estado, Array<'PAID' | 'PENDING' | 'OVERDUE' | 'VOID'>> = { APROBADO: ['PAID'], PENDIENTE: ['PENDING', 'OVERDUE'], RECHAZADO: [], ANULADO: ['VOID'] };
/** Tope por fuente: el módulo es para leer y filtrar, no para exportar todo el histórico. */
const TOPE = 1000;

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser, q: LedgerQuery) {
    let providerId: string | undefined;
    if (q.vista === 'admin' && user.role !== 'ADMIN') throw new ForbiddenException('Solo la administración ve todos los pagos');
    if (q.vista === 'proveedor') {
      const p = await this.prisma.providerProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
      if (!p) throw new ForbiddenException('No tienes perfil de proveedor');
      providerId = p.id;
    }
    const wantExp = (!q.tipo || q.tipo === 'EXPERIENCIA') && q.vista !== 'negocio';
    const wantLod = (!q.tipo || q.tipo === 'HOSPEDAJE') && q.vista !== 'proveedor';
    const wantInv = (!q.tipo || q.tipo === 'CUOTA') && (q.vista === 'admin' || q.vista === 'negocio');
    const estados: Estado[] = q.estado === 'TODOS' ? ['APROBADO', 'PENDIENTE', 'RECHAZADO', 'ANULADO'] : [q.estado];
    const at = q.desde || q.hasta
      ? { ...(q.desde ? { gte: new Date(`${q.desde}T00:00:00-05:00`) } : {}), ...(q.hasta ? { lt: new Date(new Date(`${q.hasta}T00:00:00-05:00`).getTime() + 86_400_000) } : {}) }
      : undefined;
    const dest = q.municipio ? { slug: q.municipio } : undefined;
    const texto = q.q ? { contains: q.q, mode: 'insensitive' as const } : undefined;

    const expWhere: Prisma.PaymentWhereInput = {
      status: { in: estados.flatMap((e) => ESTADO_A_PAGO[e]) },
      createdAt: at,
      booking: {
        userId: q.vista === 'viajero' ? user.id : undefined,
        providerId,
        service: dest ? { destination: dest } : undefined,
        ...(texto ? { OR: [{ code: texto }, { serviceTitle: texto }] } : {}),
      },
    };
    const lodWhere: Prisma.LodgingPaymentWhereInput = {
      status: { in: estados.flatMap((e) => ESTADO_A_PAGO[e]) },
      createdAt: at,
      booking: {
        userId: q.vista === 'viajero' ? user.id : undefined,
        business: q.vista === 'negocio' || dest ? { ownerId: q.vista === 'negocio' ? user.id : undefined, destination: dest } : undefined,
        ...(texto ? { OR: [{ code: texto }, { businessName: texto }] } : {}),
      },
    };
    const invWhere: Prisma.BusinessInvoiceWhereInput = {
      status: { in: estados.flatMap((e) => ESTADO_A_CUOTA[e]) },
      createdAt: at,
      business: { ownerId: q.vista === 'negocio' ? user.id : undefined, destination: dest, ...(texto ? { name: texto } : {}) },
    };

    const [exp, lod, inv] = await Promise.all([
      wantExp
        ? this.prisma.payment.findMany({
            where: expWhere, orderBy: { createdAt: 'desc' }, take: TOPE,
            select: { id: true, status: true, approvedAt: true, createdAt: true, amountInCents: true, paymentMethodType: true, provider: true, booking: { select: { code: true, totalCop: true, serviceTitle: true, user: { select: { fullName: true } }, service: { select: { destination: { select: { slug: true, name: true } } } } } } },
          })
        : [],
      wantLod
        ? this.prisma.lodgingPayment.findMany({
            where: lodWhere, orderBy: { createdAt: 'desc' }, take: TOPE,
            select: { id: true, status: true, approvedAt: true, createdAt: true, amountInCents: true, paymentMethodType: true, provider: true, booking: { select: { code: true, totalCop: true, businessName: true, roomName: true, user: { select: { fullName: true } }, business: { select: { destination: { select: { slug: true, name: true } } } } } } },
          })
        : [],
      wantInv
        ? this.prisma.businessInvoice.findMany({
            where: invWhere, orderBy: { createdAt: 'desc' }, take: TOPE,
            select: { id: true, code: true, status: true, paidAt: true, createdAt: true, amountCop: true, paymentMethod: true, business: { select: { name: true, destination: { select: { slug: true, name: true } } } }, plan: { select: { name: true } } },
          })
        : [],
    ]);
    // Valor en COP: los pagos en USD (PayPal) guardan centavos de dólar, así que se usa el total de la reserva.
    const rows: LedgerRow[] = [
      ...exp.map((p) => ({
        id: p.id, kind: 'EXPERIENCIA' as const, code: p.booking.code, title: p.booking.serviceTitle,
        who: p.booking.user.fullName, municipio: p.booking.service.destination,
        at: (p.approvedAt ?? p.createdAt).toISOString(), estado: PAGO_A_ESTADO[p.status] ?? 'PENDIENTE',
        amountCop: p.provider === 'PAYPAL' ? p.booking.totalCop : Number(p.amountInCents / 100n), method: p.provider === 'PAYPAL' ? 'PAYPAL' : p.paymentMethodType,
      })),
      ...lod.map((p) => ({
        id: p.id, kind: 'HOSPEDAJE' as const, code: p.booking.code, title: `${p.booking.businessName} · ${p.booking.roomName}`,
        who: p.booking.user.fullName, municipio: p.booking.business.destination,
        at: (p.approvedAt ?? p.createdAt).toISOString(), estado: PAGO_A_ESTADO[p.status] ?? 'PENDIENTE',
        amountCop: p.provider === 'PAYPAL' ? p.booking.totalCop : Number(p.amountInCents / 100n), method: p.provider === 'PAYPAL' ? 'PAYPAL' : p.paymentMethodType,
      })),
      ...inv.map((i) => ({
        id: i.id, kind: 'CUOTA' as const, code: i.code, title: `Plan ${i.plan.name}`, who: i.business.name, municipio: i.business.destination,
        at: (i.paidAt ?? i.createdAt).toISOString(), estado: CUOTA_A_ESTADO[i.status] ?? 'PENDIENTE', amountCop: i.amountCop, method: i.paymentMethod,
      })),
    ].sort((a, b) => b.at.localeCompare(a.at));

    const porTipo = { EXPERIENCIA: { count: 0, cop: 0 }, HOSPEDAJE: { count: 0, cop: 0 }, CUOTA: { count: 0, cop: 0 } };
    const porMunicipio = new Map<string, { slug: string; name: string; count: number; cop: number }>();
    for (const r of rows) {
      porTipo[r.kind].count++;
      porTipo[r.kind].cop += r.amountCop;
      const m = porMunicipio.get(r.municipio.slug) ?? { ...r.municipio, count: 0, cop: 0 };
      m.count++;
      m.cop += r.amountCop;
      porMunicipio.set(r.municipio.slug, m);
    }
    const start = (q.page - 1) * q.pageSize;
    return {
      items: rows.slice(start, start + q.pageSize),
      total: rows.length,
      page: q.page,
      pageSize: q.pageSize,
      totalCop: rows.reduce((a, r) => a + r.amountCop, 0),
      porTipo,
      porMunicipio: [...porMunicipio.values()].sort((a, b) => b.cop - a.cop),
      truncado: exp.length === TOPE || lod.length === TOPE || inv.length === TOPE,
    };
  }
}
