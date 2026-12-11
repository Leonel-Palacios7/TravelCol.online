import { z } from 'zod';
import { colombianPhone } from './schemas';

/** Eventos de los municipios (fiestas, conciertos, ferias…). Los publica cualquiera con cuenta; la administración los aprueba. */
export const EVENT_CATEGORIES = ['FIESTA', 'CONCIERTO', 'FERIA', 'CULTURA', 'DEPORTE', 'GASTRONOMIA', 'RELIGIOSO', 'OTRO'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  FIESTA: 'Fiestas', CONCIERTO: 'Conciertos', FERIA: 'Ferias y mercados', CULTURA: 'Cultura', DEPORTE: 'Deporte y aventura',
  GASTRONOMIA: 'Gastronomía', RELIGIOSO: 'Religioso', OTRO: 'Otros planes',
};
export const EVENT_CATEGORY_LABELS_EN: Record<EventCategory, string> = {
  FIESTA: 'Festivals', CONCIERTO: 'Concerts', FERIA: 'Fairs and markets', CULTURA: 'Culture', DEPORTE: 'Sports and adventure', GASTRONOMIA: 'Food', RELIGIOSO: 'Religious', OTRO: 'Other plans',
};
export const EVENT_STATUSES = ['PENDING', 'PUBLISHED', 'REJECTED', 'CANCELLED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = { PENDING: 'En revisión', PUBLISHED: 'Publicado', REJECTED: 'Rechazado', CANCELLED: 'Cancelado' };

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const opcional = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));
const fecha = z.iso.datetime({ offset: true, message: 'Fecha y hora no válidas' });
const MAX_DIAS_ADELANTE = 400;
const MAX_DURACION_DIAS = 31;

export const eventCreateSchema = z
  .object({
    title: texto(5, 120),
    description: texto(20, 2000),
    category: z.enum(EVENT_CATEGORIES),
    destination: z.string().trim().regex(/^[a-z0-9-]{2,80}$/, 'Elige un municipio'),
    venue: texto(3, 140),
    address: opcional(200),
    /** Punto del lugar (opcional). Límites aproximados de Colombia. */
    lat: z.coerce.number().min(-4.3).max(13.5).optional(),
    lng: z.coerce.number().min(-82).max(-66.8).optional(),
    startsAt: fecha,
    endsAt: fecha.optional().or(z.literal('').transform(() => undefined)),
    priceText: opcional(80),
    organizerName: texto(3, 120),
    organizerWhatsapp: colombianPhone,
    organizerEmail: z.string().trim().toLowerCase().max(254).pipe(z.email()).optional().or(z.literal('').transform(() => undefined)),
    externalUrl: z.string().trim().max(300).pipe(z.url({ protocol: /^https$/, message: 'Usa un enlace que empiece por https://' })).optional().or(z.literal('').transform(() => undefined)),
    /** Evento pago: slug de una experiencia publicada del mismo proveedor con la que se venden las entradas. */
    ticketService: z.string().trim().regex(/^[a-z0-9-]{2,140}$/).optional().or(z.literal('').transform(() => undefined)),
  })
  .strict()
  .superRefine((v, ctx) => {
    const inicio = Date.parse(v.startsAt);
    const ahora = Date.now();
    if (inicio < ahora - 3_600_000) ctx.addIssue({ code: 'custom', path: ['startsAt'], message: 'El evento debe ser en el futuro' });
    if (inicio > ahora + MAX_DIAS_ADELANTE * 86_400_000) ctx.addIssue({ code: 'custom', path: ['startsAt'], message: 'Publica eventos de los próximos 13 meses' });
    if (v.endsAt) {
      const fin = Date.parse(v.endsAt);
      if (fin < inicio) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Debe terminar después de empezar' });
      else if (fin - inicio > MAX_DURACION_DIAS * 86_400_000) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Un evento puede durar hasta 31 días' });
    }
    if ((v.lat === undefined) !== (v.lng === undefined)) ctx.addIssue({ code: 'custom', path: ['lat'], message: 'Indica latitud y longitud juntas' });
  });
export type EventCreateInput = z.input<typeof eventCreateSchema>;

export const eventSearchSchema = z
  .object({
    destination: z.string().trim().regex(/^[a-z0-9-]{2,80}$/).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    page: z.coerce.number().int().min(1).max(200).default(1),
    pageSize: z.coerce.number().int().min(1).max(48).default(12),
  })
  .strict();

export const eventAdminListSchema = z.object({ status: z.enum(EVENT_STATUSES).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }).strict();
export const eventRejectSchema = z.object({ reason: texto(5, 500) }).strict();

/** Enlace de WhatsApp (wa.me) para un celular colombiano ya validado. */
export function whatsappLink(phone: string, texto?: string) {
  const n = phone.replace(/\D/g, '');
  const num = n.startsWith('57') ? n : `57${n}`;
  return `https://wa.me/${num}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}
