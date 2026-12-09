import { z } from 'zod';
import { daysBetween, isoDaySchema, todayInBogota } from './lodging';

/**
 * Ofertas: el anfitrión o el hotel fija un % de descuento con fecha de fin. El precio con
 * descuento es el que se cobra al reservar (art. 33, Ley 1480 de 2011: toda oferta informa su vigencia).
 */
export const PROMO_MIN_PERCENT = 5;
export const PROMO_MAX_PERCENT = 70;
/** Una oferta puede durar como máximo 90 días. */
export const PROMO_MAX_DAYS = 90;

export interface PromoFields {
  promoPercent: number | null;
  promoEndsAt: Date | string | null;
}

/** % vigente de la oferta en `now`, o 0 si no hay oferta o ya terminó. */
export function activePromoPercent(p: PromoFields, now = new Date()): number {
  if (!p.promoPercent || !p.promoEndsAt) return 0;
  return new Date(p.promoEndsAt).getTime() > now.getTime() ? p.promoPercent : 0;
}

/** Precio con descuento, redondeado al peso. */
export function discounted(priceCop: number, percent: number): number {
  return percent > 0 ? Math.round((priceCop * (100 - percent)) / 100) : priceCop;
}

/** Fin de la oferta: último segundo del día indicado en hora de Colombia (UTC−5). */
export function promoEndInstant(day: string): Date {
  return new Date(`${day}T23:59:59.999-05:00`);
}

export const promoSetSchema = z
  .object({
    percent: z.coerce.number().int().min(PROMO_MIN_PERCENT, `Mínimo ${PROMO_MIN_PERCENT} %`).max(PROMO_MAX_PERCENT, `Máximo ${PROMO_MAX_PERCENT} %`),
    endsOn: isoDaySchema,
  })
  .strict()
  .refine((v) => daysBetween(todayInBogota(), v.endsOn) >= 0, { message: 'La oferta debe terminar hoy o después', path: ['endsOn'] })
  .refine((v) => daysBetween(todayInBogota(), v.endsOn) <= PROMO_MAX_DAYS, { message: `Una oferta dura máximo ${PROMO_MAX_DAYS} días`, path: ['endsOn'] });

export const offersQuerySchema = z
  .object({
    destination: z.string().trim().max(80).optional(),
    tipo: z.enum(['experiencias', 'hospedaje']).optional(),
  })
  .strict();
