import { z } from 'zod';

/** Mensajes entre viajeros y negocios, verificación y reportes ("Mensajes y confianza"). */
export const MESSAGE_MAX = 2000;

const texto = (min: number, max: number) =>
  z.string().trim().min(min, `Escribe al menos ${min} caracteres`).max(max, `Máximo ${max} caracteres`);

export const messageCreateSchema = z.object({ body: texto(1, MESSAGE_MAX) }).strict();
export type MessageCreateInput = z.infer<typeof messageCreateSchema>;

export const conversationListSchema = z
  .object({
    /** "viajero": lo que escribí a negocios; "negocio": lo que me escriben a mis negocios. */
    como: z.enum(['viajero', 'negocio']).default('viajero'),
    page: z.coerce.number().int().min(1).max(200).default(1),
  })
  .strict();

export const conversationBlockSchema = z.object({ blocked: z.boolean() }).strict();

export const VERIFICATION_DOC_TYPES = ['RUT', 'CAMARA_COMERCIO', 'RNT'] as const;
export const VERIFICATION_DOC_LABELS: Record<(typeof VERIFICATION_DOC_TYPES)[number], string> = {
  RUT: 'RUT (DIAN)',
  CAMARA_COMERCIO: 'Certificado de Cámara de Comercio',
  RNT: 'Registro Nacional de Turismo (RNT)',
};
export const verificationUploadSchema = z.object({ type: z.enum(VERIFICATION_DOC_TYPES) }).strict();
export const verificationReviewSchema = z
  .object({ decision: z.enum(['VERIFIED', 'REJECTED']), notes: z.string().trim().max(500).optional() })
  .strict()
  .refine((v) => v.decision === 'VERIFIED' || (v.notes?.length ?? 0) >= 5, { message: 'Explica al dueño por qué se rechaza', path: ['notes'] });
export const adminVerificationListSchema = z
  .object({ status: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).default('PENDING'), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();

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
export const reportCreateSchema = z.object({ reason: z.enum(REPORT_REASONS), details: texto(10, 1000) }).strict();
export const adminReportListSchema = z
  .object({ status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).default('OPEN'), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();
export const reportResolveSchema = z
  .object({ status: z.enum(['RESOLVED', 'DISMISSED']), note: texto(5, 500) })
  .strict();

/** "Suele responder en menos de una hora / unas horas / un día". null si no hay datos suficientes. */
export function responseTimeLabel(minutes: number | null | undefined): string | null {
  if (minutes == null) return null;
  if (minutes <= 60) return 'Suele responder en menos de una hora';
  if (minutes <= 6 * 60) return 'Suele responder en pocas horas';
  if (minutes <= 24 * 60) return 'Suele responder en el día';
  return 'Puede tardar más de un día en responder';
}
