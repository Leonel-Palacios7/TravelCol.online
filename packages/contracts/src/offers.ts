import { z } from 'zod';
import { daysBetween, todayInBogota } from './dates';
import { isoDaySchema } from './lodging';
import { PROMO_MAX_DAYS, PROMO_MAX_PERCENT, PROMO_MIN_PERCENT } from './promo';

/**
 * Ofertas: el anfitrión o el hotel fija un % de descuento con fecha de fin. El precio con
 * descuento es el que se cobra al reservar (art. 33, Ley 1480 de 2011: toda oferta informa su vigencia).
 */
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
