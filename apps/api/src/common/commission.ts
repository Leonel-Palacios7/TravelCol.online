import { applyBps } from '@travelcol/contracts';
import { env } from '../config/env';
import type { PrismaService, Tx } from './prisma.service';

type Db = PrismaService | Tx;

/**
 * Comisión de experiencias (también eventos pagos y paquetes): la comisión general (configurable por
 * el admin, 12 %) para TODOS los planes. Decisión de Leonel (11-dic-2026, tarde): Gratis, Destacado y
 * Premium pagan igual comisión y pasarela; el plan pago da visibilidad, no descuento en comisión.
 */
export async function experienceCommissionBps(_db: Db, _providerId: string, baseBps: number): Promise<number> {
  return baseBps;
}

/** Comisión de hospedaje: LODGING_COMMISSION_BPS (8 %) para todos los planes. */
export async function lodgingCommissionBps(_db: Db, _businessId: string): Promise<number> {
  return env().LODGING_COMMISSION_BPS;
}

/** Lo que le corresponde al hotel de una reserva (total menos reembolso) y la comisión sobre eso. */
export function lodgingSplit(b: { totalCop: number; refundCop: number | null; commissionBps: number }) {
  const retained = b.totalCop - (b.refundCop ?? 0);
  const commissionCop = applyBps(retained, b.commissionBps);
  return { retained, commissionCop, afterCommission: retained - commissionCop };
}
