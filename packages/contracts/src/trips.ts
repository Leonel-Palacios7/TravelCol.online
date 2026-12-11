import { z } from 'zod';

/**
 * Planificador de viaje: el viajero arma su itinerario por días con experiencias, negocios,
 * eventos, sitios turísticos y notas propias. Se guarda en su cuenta (no en el navegador).
 */
export const TRIP_ITEM_KINDS = ['EXPERIENCE', 'BUSINESS', 'EVENT', 'SITE', 'NOTE'] as const;
export type TripItemKind = (typeof TRIP_ITEM_KINDS)[number];
/** Tipos que apuntan a una ficha pública: el servidor toma el título de la base de datos. */
export const TRIP_ITEM_CON_FICHA: readonly TripItemKind[] = ['EXPERIENCE', 'BUSINESS', 'EVENT'];

export const TRIP_MAX_DIAS = 14;
export const TRIP_MAX_PLANES = 20;
export const TRIP_MAX_ITEMS = 60;

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const opcional = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));
const fechaDia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD');
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usa el formato HH:MM');
const slug = z.string().trim().regex(/^[a-z0-9-]{2,140}$/);

export const tripCreateSchema = z
  .object({
    title: texto(3, 80),
    destination: slug.optional(),
    startDate: fechaDia.optional().or(z.literal('').transform(() => undefined)),
    days: z.coerce.number().int().min(1).max(TRIP_MAX_DIAS).default(2),
  })
  .strict();
export type TripCreateInput = z.input<typeof tripCreateSchema>;

export const tripUpdateSchema = z
  .object({
    title: texto(3, 80).optional(),
    startDate: fechaDia.nullable().optional().or(z.literal('').transform(() => null)),
    days: z.coerce.number().int().min(1).max(TRIP_MAX_DIAS).optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const tripItemCreateSchema = z
  .object({
    kind: z.enum(TRIP_ITEM_KINDS),
    /** Slug de la experiencia, negocio o evento (obligatorio para esos tipos). */
    ref: slug.optional(),
    /** Título para sitios y notas (en fichas lo pone el servidor). */
    title: opcional(140),
    day: z.coerce.number().int().min(1).max(TRIP_MAX_DIAS),
    time: hora.optional().or(z.literal('').transform(() => undefined)),
    note: opcional(300),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (TRIP_ITEM_CON_FICHA.includes(v.kind) && !v.ref) ctx.addIssue({ code: 'custom', path: ['ref'], message: 'Falta la ficha' });
    if (!TRIP_ITEM_CON_FICHA.includes(v.kind) && (!v.title || v.title.length < 2)) ctx.addIssue({ code: 'custom', path: ['title'], message: 'Escribe un título' });
  });
export type TripItemCreateInput = z.input<typeof tripItemCreateSchema>;

export const tripItemUpdateSchema = z
  .object({
    day: z.coerce.number().int().min(1).max(TRIP_MAX_DIAS).optional(),
    time: hora.nullable().optional().or(z.literal('').transform(() => null)),
    note: z.string().trim().max(300).nullable().optional(),
    /** Subir o bajar dentro del mismo día. */
    move: z.enum(['up', 'down']).optional(),
  })
  .strict();
