import { z } from 'zod';
import { BUSINESS_PAYMENT_METHODS } from './enums';

/**
 * Extras a la carta (Leonel, 11-dic-2026): publicidad que el negocio compra aparte de su plan.
 * - IMPULSO_TEMPORADA: su negocio en la «Vitrina de temporada» del inicio, del calendario de fiestas
 *   y de la guía de su municipio, por semanas, a precio fijo por semana.
 * - EVENTO_DESTACADO: su evento primero y resaltado en la agenda hasta que termine, precio único.
 * El pago lo registra la administración (transferencia, Nequi, efectivo…).
 */
<<<<<<< HEAD
export const EXTRA_TYPES = ['IMPULSO_TEMPORADA', 'EVENTO_DESTACADO', 'VITRINA_INICIO', 'VITRINA_CALENDARIO'] as const;
/** Vitrinas: un cupo en la vitrina del inicio o del calendario, solo en semanas de temporada. */
export const VITRINA_TYPES = ['VITRINA_INICIO', 'VITRINA_CALENDARIO'] as const;
export type VitrinaType = (typeof VITRINA_TYPES)[number];
export const esVitrina = (t: string): t is VitrinaType => (VITRINA_TYPES as readonly string[]).includes(t);
/** Cupos por semana y municipio en cada vitrina (la administración lo puede cambiar). */
export const VITRINA_CUPOS_DEFAULT = 4;
=======
export const EXTRA_TYPES = ['IMPULSO_TEMPORADA', 'EVENTO_DESTACADO'] as const;
>>>>>>> origin/main
export type ExtraType = (typeof EXTRA_TYPES)[number];
export const EXTRA_STATUSES = ['PENDING_PAYMENT', 'PAID', 'CANCELLED'] as const;
export type ExtraStatus = (typeof EXTRA_STATUSES)[number];

export const EXTRA_PRECIOS: Record<ExtraType, { priceCop: number; porSemana: boolean }> = {
  IMPULSO_TEMPORADA: { priceCop: 40_000, porSemana: true },
  EVENTO_DESTACADO: { priceCop: 20_000, porSemana: false },
<<<<<<< HEAD
  VITRINA_INICIO: { priceCop: 60_000, porSemana: true },
  VITRINA_CALENDARIO: { priceCop: 35_000, porSemana: true },
=======
>>>>>>> origin/main
};
export const EXTRA_LABELS: Record<ExtraType, readonly [es: string, en: string]> = {
  IMPULSO_TEMPORADA: ['Impulso de temporada', 'Seasonal boost'],
  EVENTO_DESTACADO: ['Evento destacado', 'Featured event'],
<<<<<<< HEAD
  VITRINA_INICIO: ['Vitrina en el inicio', 'Home page showcase'],
  VITRINA_CALENDARIO: ['Vitrina en el calendario', 'Calendar showcase'],
=======
>>>>>>> origin/main
};
export const EXTRA_STATUS_LABELS: Record<ExtraStatus, readonly [es: string, en: string]> = {
  PENDING_PAYMENT: ['Pendiente de pago', 'Awaiting payment'],
  PAID: ['Pagado', 'Paid'],
  CANCELLED: ['Cancelado', 'Cancelled'],
};
export const EXTRA_MAX_SEMANAS = 8;

<<<<<<< HEAD
export type ExtraPreciosCop = Record<ExtraType, number>;
export const EXTRA_PRECIOS_DEFAULT: ExtraPreciosCop = Object.fromEntries(EXTRA_TYPES.map((t) => [t, EXTRA_PRECIOS[t].priceCop])) as ExtraPreciosCop;

/** Valor de un extra: por semana (impulso y vitrinas) o único (evento). `precios` = los vigentes que fijó la administración. */
export const extraPrecio = (type: ExtraType, weeks = 1, precios: ExtraPreciosCop = EXTRA_PRECIOS_DEFAULT) => precios[type] * (EXTRA_PRECIOS[type].porSemana ? weeks : 1);
=======
/** Valor de un extra: por semana (impulso) o único (evento). */
export const extraPrecio = (type: ExtraType, weeks = 1) => EXTRA_PRECIOS[type].priceCop * (EXTRA_PRECIOS[type].porSemana ? weeks : 1);
>>>>>>> origin/main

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
<<<<<<< HEAD
  z.object({
    type: z.enum(VITRINA_TYPES),
    businessId: z.string().uuid(),
    /** Lunes de una semana de temporada (fiestas del municipio, fechas especiales o festivo). */
    weekStart: fecha,
  }).strict(),
]);

/** Configuración de extras que edita la administración: precios y cupos de las vitrinas. */
export const extraConfigSchema = z.object({
  precios: z.object(Object.fromEntries(EXTRA_TYPES.map((t) => [t, z.coerce.number().int().min(1_000, 'Mínimo $1.000').max(5_000_000)])) as Record<ExtraType, z.ZodCoercedNumber>).strict(),
  cupos: z.coerce.number().int().min(1).max(30),
}).strict();
export type ExtraConfig = z.output<typeof extraConfigSchema>;

/** Semanas de vitrina disponibles para un municipio. */
export const extraSemanasSchema = z.object({ destination: z.string().regex(/^[a-z0-9-]{2,80}$/), type: z.enum(VITRINA_TYPES) }).strict();
=======
]);
>>>>>>> origin/main
export type ExtraCreateInput = z.input<typeof extraCreateSchema>;

export const extraListSchema = z
  .object({ status: z.enum(EXTRA_STATUSES).optional(), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();
export const extraPaySchema = z.object({ method: z.enum(BUSINESS_PAYMENT_METHODS), reference: z.string().trim().min(3).max(120) }).strict();
export const extraCancelSchema = z.object({ reason: z.string().trim().min(5).max(500) }).strict();
