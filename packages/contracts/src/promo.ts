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
