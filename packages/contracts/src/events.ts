import { z } from 'zod';
import { colombianPhone } from './schemas';

/** Tipos de evento del calendario municipal. */
export const EVENT_CATEGORIES = ['FIESTA', 'CONCIERTO', 'FERIA', 'CULTURA', 'DEPORTE', 'GASTRONOMIA', 'RELIGIOSO', 'OTRO'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_STATUSES = ['PENDING', 'PUBLISHED', 'REJECTED', 'CANCELLED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  FIESTA: 'Fiestas',
  CONCIERTO: 'Conciertos',
  FERIA: 'Ferias y mercados',
  CULTURA: 'Cultura',
  DEPORTE: 'Deporte y aventura',
  GASTRONOMIA: 'Gastronomía',
  RELIGIOSO: 'Religioso',
  OTRO: 'Planes especiales',
};

const texto = (min: number, max: number) =>
  z.string().trim().min(min, `Mínimo ${min} caracteres`).max(max, `Máximo ${max} caracteres`);
const textoOpcional = (max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(max, `Máximo ${max} caracteres`).optional());

/** Fecha y hora local de Colombia tal como la entrega un <input type="datetime-local">. */
const fechaLocal = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Elige fecha y hora');

/** Convierte "AAAA-MM-DDTHH:mm" (hora de Colombia, UTC-5 todo el año) a Date. */
export function fechaColombia(local: string): Date {
  return new Date(`${local}:00-05:00`);
}

/**
 * Propuesta de evento enviada por un organizador. Queda pendiente hasta que la administración
 * la revise: nada se publica sin moderación.
 */
export const eventProposalSchema = z
  .object({
    title: texto(5, 140),
    destinationSlug: z.string().trim().min(2).max(80),
    category: z.enum(EVENT_CATEGORIES, { message: 'Elige el tipo de evento' }),
    description: texto(30, 3000),
    startsAt: fechaLocal,
    endsAt: z.preprocess((v) => (v === '' ? undefined : v), fechaLocal.optional()),
    venue: texto(3, 160),
    address: textoOpcional(200),
    priceInfo: textoOpcional(80),
    organizerName: texto(3, 120),
    organizerEmail: z.string().trim().toLowerCase().max(254).pipe(z.email({ message: 'Ingresa un correo electrónico válido' })),
    organizerPhone: colombianPhone,
    website: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.url({ protocol: /^https?$/, message: 'Escribe una dirección web completa (https://…)' }).max(200).optional(),
    ),
    acceptTerms: z.literal(true, { message: 'Debes aceptar las condiciones de publicación' }),
  })
  .strict()
  .refine((v) => !v.endsAt || v.endsAt > v.startsAt, { message: 'La hora de cierre debe ser posterior al inicio', path: ['endsAt'] })
  .refine((v) => fechaColombia(v.startsAt).getTime() > Date.now() - 60 * 60 * 1000, { message: 'El evento debe ser en el futuro', path: ['startsAt'] });
export type EventProposalInput = z.input<typeof eventProposalSchema>;

export const eventListQuerySchema = z
  .object({
    destination: z.string().trim().max(80).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(60),
  })
  .strict();

export const eventModerationSchema = z
  .object({
    status: z.enum(['PUBLISHED', 'REJECTED', 'CANCELLED']),
    note: textoOpcional(500),
    isFeatured: z.boolean().optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .strict();

/** Evento tal como lo entrega la API pública. */
export interface EventPublicDto {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  description: string;
  startsAt: string;
  endsAt: string | null;
  venue: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  priceInfo: string | null;
  organizerName: string;
  organizerPhone: string | null;
  website: string | null;
  isFeatured: boolean;
  isDemo: boolean;
  destination: { slug: string; name: string };
}
