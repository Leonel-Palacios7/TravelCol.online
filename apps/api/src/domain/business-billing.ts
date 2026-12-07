/**
 * Reglas de la suscripción mensual del directorio de negocios (funciones puras, probadas en
 * test/unit/domain.spec.ts). Ver docs/directorio-negocios.md.
 *
 * - Cada cuota cubre un mes de publicación.
 * - Una cuota vence `graceDays` días después del inicio de su periodo.
 * - Si vence sin pagarse, el negocio se desactiva (deja de ser público) hasta ponerse al día.
 * - Un pago puntual extiende la cobertura desde la fecha pagada; uno tardío la cuenta desde el día
 *   del pago (no se cobra el tiempo en que el negocio estuvo desactivado).
 */
import type { BusinessStatus } from '../generated/prisma/client';

const DAY_MS = 86_400_000;

/** Suma meses en UTC conservando la hora; si el día no existe (31 → febrero), usa el último día. */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** Fecha hasta la que queda cubierta la publicación después de pagar una cuota. */
export function coverageAfterPayment(paidThrough: Date | null, now: Date, months = 1): Date {
  const base = paidThrough && paidThrough.getTime() > now.getTime() ? paidThrough : now;
  return addMonths(base, months);
}

/** Vencimiento de una cuota cuyo periodo empieza en `periodStart`. */
export const dueDateFor = (periodStart: Date, graceDays: number) => addDays(periodStart, graceDays);

/** ¿Hay que emitir ya la cuota del siguiente mes? (aviso anticipado de `noticeDays`). */
export function needsRenewalInvoice(status: BusinessStatus, paidThrough: Date | null, now: Date, noticeDays: number): boolean {
  if (status !== 'ACTIVE' || !paidThrough) return false;
  return paidThrough.getTime() - now.getTime() <= noticeDays * DAY_MS;
}

/** Estado del negocio después de registrar un pago. */
export function statusAfterPayment(current: BusinessStatus, coverage: Date, now: Date, hasOtherOverdue: boolean): BusinessStatus {
  if (current === 'PENDING_REVIEW' || current === 'REJECTED') return current;
  if (hasOtherOverdue || coverage.getTime() <= now.getTime()) return current === 'ACTIVE' ? 'SUSPENDED' : current;
  return 'ACTIVE';
}

/** Solo un negocio publicado se desactiva por mora; los demás ya no son públicos. */
export const shouldSuspendForDebt = (status: BusinessStatus, hasOverdue: boolean) => status === 'ACTIVE' && hasOverdue;
