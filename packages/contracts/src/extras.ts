import { z } from 'zod';
import { BUSINESS_PAYMENT_METHODS } from './enums';

/**
 * Extras a la carta (Leonel, 11-dic-2026): publicidad que el negocio compra aparte de su plan.
 * - IMPULSO_TEMPORADA: su negocio en la «Vitrina de temporada» del inicio, del calendario de fiestas
 *   y de la guía de su municipio, por semanas, a precio fijo por semana.
 * - EVENTO_DESTACADO: su evento primero y resaltado en la agenda hasta que termine, precio único.
 * El pago lo registra la administración (transferencia, Nequi, efectivo…).
 */
export const EXTRA_TYPES = ['IMPULSO_TEMPORADA', 'EVENTO_DESTACADO'] as const;
export type ExtraType = (typeof EXTRA_TYPES)[number];
export const EXTRA_STATUSES = ['PENDING_PAYMENT', 'PAID', 'CANCELLED'] as const;
export type ExtraStatus = (typeof EXTRA_STATUSES)[number];

export const EXTRA_PRECIOS: Record<ExtraType, { priceCop: number; porSemana: boolean }> = {
  IMPULSO_TEMPORADA: { priceCop: 40_000, porSemana: true },
  EVENTO_DESTACADO: { priceCop: 20_000, porSemana: false },
};
export const EXTRA_LABELS: Record<ExtraType, readonly [es: string, en: string]> = {
  IMPULSO_TEMPORADA: ['Impulso de temporada', 'Seasonal boost'],
  EVENTO_DESTACADO: ['Evento destacado', 'Featured event'],
};
export const EXTRA_STATUS_LABELS: Record<ExtraStatus, readonly [es: string, en: string]> = {
  PENDING_PAYMENT: ['Pendiente de pago', 'Awaiting payment'],
  PAID: ['Pagado', 'Paid'],
  CANCELLED: ['Cancelado', 'Cancelled'],
};
export const EXTRA_MAX_SEMANAS = 8;

/** Valor de un extra: por semana (impulso) o único (evento). */
export const extraPrecio = (type: ExtraType, weeks = 1) => EXTRA_PRECIOS[type].priceCop * (EXTRA_PRECIOS[type].porSemana ? weeks : 1);

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (AAAA-MM-DD)');

export const extraCreateSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('IMPULSO_TEMPORADA'),
    businessId: z.string().uuid(),
    /** Primer día de la vitrina (hora de Colombia). */
    startDate: fecha,
    weeks: z.coerce.number().int().min(1, 'Mínimo 1 semana').max(EXTRA_MAX_SEMANAS, `Máximo ${EXTRA_MAX_SEMANAS} semanas`),
  }).strict(),
  z.object({
    type: z.literal('EVENTO_DESTACADO'),
    eventId: z.string().uuid(),
  }).strict(),
]);
export type ExtraCreateInput = z.input<typeof extraCreateSchema>;

export const extraListSchema = z
  .object({ status: z.enum(EXTRA_STATUSES).optional(), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();
export const extraPaySchema = z.object({ method: z.enum(BUSINESS_PAYMENT_METHODS), reference: z.string().trim().min(3).max(120) }).strict();
export const extraCancelSchema = z.object({ reason: z.string().trim().min(5).max(500) }).strict();
