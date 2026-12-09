/** Mensajes y confianza: constantes y etiquetas sin dependencias (usables en el navegador sin Zod). */
export const MESSAGE_MAX = 2000;
export const VERIFICATION_DOC_TYPES = ['RUT', 'CAMARA_COMERCIO', 'RNT'] as const;
export const VERIFICATION_DOC_LABELS: Record<(typeof VERIFICATION_DOC_TYPES)[number], string> = {
  RUT: 'RUT (DIAN)',
  CAMARA_COMERCIO: 'Certificado de Cámara de Comercio',
  RNT: 'Registro Nacional de Turismo (RNT)',
};
export const REPORT_REASONS = ['WRONG_INFO', 'CLOSED', 'FRAUD', 'OVERCHARGE', 'INAPPROPRIATE', 'ILLEGAL', 'OTHER'] as const;
export const REPORT_REASON_LABELS: Record<(typeof REPORT_REASONS)[number], string> = {
  WRONG_INFO: 'Datos equivocados (dirección, teléfono, horario)',
  CLOSED: 'El negocio cerró o no existe',
  FRAUD: 'Posible estafa o suplantación',
  OVERCHARGE: 'Cobros abusivos o precios engañosos',
  INAPPROPRIATE: 'Trato o mensajes inapropiados',
  ILLEGAL: 'Actividad ilegal (p. ej. venta a menores)',
  OTHER: 'Otro motivo',
};
/** "Suele responder en menos de una hora / unas horas / un día". null si no hay datos suficientes. */
export function responseTimeLabel(minutes: number | null | undefined): string | null {
  if (minutes == null) return null;
  if (minutes <= 60) return 'Suele responder en menos de una hora';
  if (minutes <= 6 * 60) return 'Suele responder en pocas horas';
  if (minutes <= 24 * 60) return 'Suele responder en el día';
  return 'Puede tardar más de un día en responder';
}
