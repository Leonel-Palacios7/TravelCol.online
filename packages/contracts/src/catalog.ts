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
export const BUSINESS_SORTS = ['destacados', 'calificacion', 'nombre', 'recientes'] as const;
/** Plazos sugeridos de pago del plan; también se acepta cualquier número de 1 a 48. */
export const BILLING_TERMS = [1, 6, 12, 24, 36, 48] as const;
export const MAX_BILLING_MONTHS = 48;
/** Meses de regalo en el primer pago de un negocio nuevo. */
export const WELCOME_BONUS_MONTHS = 1;
export const PAYOUT_METHODS = ['BANK', 'NEQUI', 'DAVIPLATA'] as const;
export const PAYOUT_ACCOUNT_TYPES = ['AHORROS', 'CORRIENTE'] as const;
/** CC cédula, CE cédula de extranjería, NIT, PP pasaporte. */
export const PAYOUT_LEGAL_ID_TYPES = ['CC', 'CE', 'NIT', 'PP'] as const;
export const PAYOUT_TIMINGS = ['AFTER_SERVICE', 'ON_APPROVAL', 'AFTER_CANCEL_WINDOW'] as const;
