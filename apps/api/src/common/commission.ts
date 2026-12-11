import { applyBps } from '@travelcol/contracts';
import { env } from '../config/env';
import type { PrismaService, Tx } from './prisma.service';

type Db = PrismaService | Tx;

/**
 * Negocio con plan pago vigente (Destacado o Premium, incluida la prueba gratis): publicado,
 * con plan de precio mayor a cero y cobertura al día.
 */
const conPlanPago = (now: Date) => ({ status: 'ACTIVE' as const, plan: { priceCop: { gt: 0 } }, paidThrough: { gte: now } });

/**
 * Comisión de experiencias (también eventos pagos y paquetes): 0 % si el proveedor tiene un negocio
 * con plan pago en el directorio; si no, la comisión general (configurable por el admin, 12 %).
 */
export async function experienceCommissionBps(db: Db, providerId: string, baseBps: number, now = new Date()): Promise<number> {
  const provider = await db.providerProfile.findUnique({ where: { id: providerId }, select: { userId: true } });
  if (!provider) return baseBps;
  const paid = await db.business.count({ where: { ownerId: provider.userId, ...conPlanPago(now) } });
  return paid > 0 ? 0 : baseBps;
}

/** Comisión de hospedaje: 0 % si el hotel tiene plan pago; si no, LODGING_COMMISSION_BPS (8 %). */
export async function lodgingCommissionBps(db: Db, businessId: string, now = new Date()): Promise<number> {
  const paid = await db.business.count({ where: { id: businessId, ...conPlanPago(now) } });
  return paid > 0 ? 0 : env().LODGING_COMMISSION_BPS;
}

/** Lo que le corresponde al hotel de una reserva (total menos reembolso) y la comisión sobre eso. */
export function lodgingSplit(b: { totalCop: number; refundCop: number | null; commissionBps: number }) {
  const retained = b.totalCop - (b.refundCop ?? 0);
  const commissionCop = applyBps(retained, b.commissionBps);
  return { retained, commissionCop, afterCommission: retained - commissionCop };
}
