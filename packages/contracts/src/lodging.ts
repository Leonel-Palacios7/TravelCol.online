import { z } from 'zod';
import { colombianPhone } from './schemas';

/**
 * Hospedaje por noches. Las fechas son días calendario de Colombia en formato "AAAA-MM-DD":
 * la noche del día D es la que empieza el día D (entrada D, salida D+1).
 */
export const MAX_NIGHTS = 30;
/** Hasta cuántos días adelante se puede reservar o editar el calendario. */
export const LODGING_HORIZON_DAYS = 365;
export const LODGING_AMENITIES = [
  'wifi', 'aire', 'ventilador', 'tv', 'bano-privado', 'agua-caliente', 'desayuno', 'piscina', 'parqueadero', 'mascotas', 'cocina', 'balcon',
] as const;
export const AMENITY_LABELS: Record<(typeof LODGING_AMENITIES)[number], string> = {
  wifi: 'Wi-Fi', aire: 'Aire acondicionado', ventilador: 'Ventilador', tv: 'Televisor', 'bano-privado': 'Baño privado',
  'agua-caliente': 'Agua caliente', desayuno: 'Desayuno incluido', piscina: 'Piscina', parqueadero: 'Parqueadero',
  mascotas: 'Acepta mascotas', cocina: 'Cocina', balcon: 'Balcón o terraza',
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isoDaySchema = z
  .string()
  .regex(ISO_DAY, 'Usa el formato AAAA-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), 'Fecha inválida');

const DAY_MS = 86_400_000;
const dayNum = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY_MS;
export const addDays = (d: string, n: number) => new Date((dayNum(d) + n) * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => dayNum(b) - dayNum(a);

/** Hoy en Colombia (UTC−5), "AAAA-MM-DD". */
export function todayInBogota(now = new Date()) {
  return new Date(now.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
}

/** Noches de una estadía: [entrada, salida). */
export function stayNights(checkIn: string, checkOut: string): string[] {
  const n = daysBetween(checkIn, checkOut);
  return Array.from({ length: Math.max(0, n) }, (_, i) => addDays(checkIn, i));
}

const stayShape = {
  checkIn: isoDaySchema,
  checkOut: isoDaySchema,
  guests: z.coerce.number().int().min(1).max(30),
};
const stayRefine = <T extends { checkIn: string; checkOut: string }>(s: z.ZodType<T>) =>
  s
    .refine((v) => daysBetween(v.checkIn, v.checkOut) >= 1, { message: 'La salida debe ser después de la entrada', path: ['checkOut'] })
    .refine((v) => daysBetween(v.checkIn, v.checkOut) <= MAX_NIGHTS, { message: `Máximo ${MAX_NIGHTS} noches por reserva`, path: ['checkOut'] });

/** Consulta de disponibilidad de un hotel para unas fechas. */
export const staySearchSchema = stayRefine(z.object(stayShape).strict());

/** Reserva de una habitación. */
export const lodgingBookingCreateSchema = stayRefine(
  z
    .object({
      ...stayShape,
      roomId: z.uuid(),
      contactPhone: colombianPhone,
      notes: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(500).optional()),
    })
    .strict(),
);
export type LodgingBookingCreateInput = z.input<typeof lodgingBookingCreateSchema>;

const roomFields = {
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().min(20).max(1000),
  maxGuests: z.coerce.number().int().min(1).max(30),
  beds: z.string().trim().min(3).max(120),
  units: z.coerce.number().int().min(1).max(200),
  basePriceCop: z.coerce.number().int().min(10_000).max(50_000_000),
  amenities: z.array(z.enum(LODGING_AMENITIES)).max(LODGING_AMENITIES.length).default([]),
};
export const roomCreateSchema = z.object(roomFields).strict();
export type RoomCreateInput = z.input<typeof roomCreateSchema>;
export const roomUpdateSchema = z
  .object({ ...roomFields, amenities: z.array(z.enum(LODGING_AMENITIES)).max(LODGING_AMENITIES.length), isActive: z.boolean() })
  .partial()
  .strict();

/** Ajuste del calendario por rango de fechas: precio especial (null = base) y/o cierre. */
export const calendarUpdateSchema = z
  .object({
    from: isoDaySchema,
    to: isoDaySchema,
    priceCop: z.number().int().min(10_000).max(50_000_000).nullable().optional(),
    closed: z.boolean().optional(),
  })
  .strict()
  .refine((v) => daysBetween(v.from, v.to) >= 0, { message: 'El rango termina antes de empezar', path: ['to'] })
  .refine((v) => daysBetween(v.from, v.to) < 366, { message: 'Máximo un año por ajuste', path: ['to'] })
  .refine((v) => v.priceCop !== undefined || v.closed !== undefined, { message: 'Indica un precio o si se cierra' });

export const calendarQuerySchema = z
  .object({ from: isoDaySchema, to: isoDaySchema })
  .strict()
  .refine((v) => daysBetween(v.from, v.to) >= 0 && daysBetween(v.from, v.to) <= 92, { message: 'Consulta hasta 3 meses', path: ['to'] });

/** Liquidación al hotel: costo real de Wompi (según su panel) y referencia de la transferencia. */
export const lodgingPayoutSchema = z
  .object({
    feeCop: z.coerce.number().int().min(0).max(50_000_000),
    reference: z.string().trim().min(3).max(120),
  })
  .strict();

/** Hora de llegada de referencia (hora de Colombia) para contar la anticipación de una cancelación. */
export const LODGING_CHECKIN_HOUR = 15;
/** Instante de llegada (UTC) de una fecha AAAA-MM-DD: 15:00 en Bogotá = 20:00 UTC. */
export const checkInInstant = (d: string) => new Date(`${d}T${String(LODGING_CHECKIN_HOUR + 5).padStart(2, '0')}:00:00Z`);

export const lodgingPolicySchema = z.object({ policy: z.enum(['FLEXIBLE', 'MODERATE', 'STRICT']) }).strict();
export const lodgingRefundSchema = z.object({ reference: z.string().trim().min(3).max(120) }).strict();
export const lodgingCancelSchema = z.object({ reason: z.string().trim().max(500).optional() }).strict();
