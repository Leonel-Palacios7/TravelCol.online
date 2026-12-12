/** Constantes de catálogo, planes y pagos sin dependencias (usables en el navegador sin Zod). */
export const SERVICE_DURATIONS = ['corta', 'medio-dia', 'dia-completo', 'varios-dias'] as const;
export type ServiceDuration = (typeof SERVICE_DURATIONS)[number];
/** Rango en minutos de cada filtro de duración [mín, máx). */
export const SERVICE_DURATION_RANGES: Record<ServiceDuration, [number, number]> = {
  corta: [0, 180],
  'medio-dia': [180, 361],
  'dia-completo': [361, 1440],
  'varios-dias': [1440, 60 * 24 * 15],
};
/** Hasta dónde vende o atiende un negocio en línea. */
export const ONLINE_COVERAGE = ['MUNICIPIO', 'DEPARTAMENTO', 'NACIONAL'] as const;
export type OnlineCoverage = (typeof ONLINE_COVERAGE)[number];
export const ONLINE_COVERAGE_LABELS: Record<OnlineCoverage, string> = {
  MUNICIPIO: 'Su municipio',
  DEPARTAMENTO: 'Todo Cundinamarca',
  NACIONAL: 'Todo Colombia',
};

/**
 * Dominio (sin "www.") de una dirección https. Rechaza IP, localhost y nombres sin punto.
 * Devuelve null si no sirve como dominio propio.
 */
export function dominioDe(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

/** Registro TXT que el negocio publica en su DNS para demostrar que el dominio es suyo. */
export const DOMAIN_TXT_PREFIX = 'travelcol-verificacion=';

export const BUSINESS_SORTS = ['destacados', 'calificacion', 'nombre', 'recientes'] as const;
/** Plazos sugeridos de pago del plan; también se acepta cualquier número de 1 a 48. */
export const BILLING_TERMS = [1, 6, 12, 24, 36, 48] as const;
export const MAX_BILLING_MONTHS = 48;
/** Meses de regalo en el primer pago de un negocio nuevo. */
export const WELCOME_BONUS_MONTHS = 1;
/** Referidos: el negocio que trae a otro que paga un plan gana este número de meses (por cada referido). */
export const REFERRAL_BONUS_MONTHS = 1;
/** Tope de premios por negocio, para que el beneficio no se convierta en un negocio aparte. */
export const REFERRAL_MAX_REWARDS = 12;
/** Plan anual: cada pago de 12 meses o más suma meses de regalo (se acumula con el de bienvenida). */
export const ANNUAL_BONUS_MIN_MONTHS = 12;
export const ANNUAL_BONUS_MONTHS = 1;
/** Meses de regalo por pagar un plazo largo (0 si el plazo es menor a un año). */
export const annualBonusMonths = (months: number) => (months >= ANNUAL_BONUS_MIN_MONTHS ? ANNUAL_BONUS_MONTHS : 0);
export const PAYOUT_METHODS = ['BANK', 'NEQUI', 'DAVIPLATA'] as const;
export const PAYOUT_ACCOUNT_TYPES = ['AHORROS', 'CORRIENTE'] as const;
/** CC cédula, CE cédula de extranjería, NIT, PP pasaporte. */
export const PAYOUT_LEGAL_ID_TYPES = ['CC', 'CE', 'NIT', 'PP'] as const;
export const PAYOUT_TIMINGS = ['AFTER_SERVICE', 'ON_APPROVAL', 'AFTER_CANCEL_WINDOW'] as const;
