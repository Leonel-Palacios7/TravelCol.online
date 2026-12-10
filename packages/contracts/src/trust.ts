import { z } from 'zod';
import { MESSAGE_MAX, REPORT_REASONS, VERIFICATION_DOC_TYPES } from './trust-labels';

/** Mensajes entre viajeros y negocios, verificación y reportes ("Mensajes y confianza"). */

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

export const verificationUploadSchema = z.object({ type: z.enum(VERIFICATION_DOC_TYPES) }).strict();
export const verificationReviewSchema = z
  .object({ decision: z.enum(['VERIFIED', 'REJECTED']), notes: z.string().trim().max(500).optional() })
  .strict()
  .refine((v) => v.decision === 'VERIFIED' || (v.notes?.length ?? 0) >= 5, { message: 'Explica al dueño por qué se rechaza', path: ['notes'] });
export const adminVerificationListSchema = z
  .object({ status: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).default('PENDING'), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();

export const reportCreateSchema = z.object({ reason: z.enum(REPORT_REASONS), details: texto(10, 1000) }).strict();
export const adminReportListSchema = z
  .object({ status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).default('OPEN'), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();
export const reportResolveSchema = z
  .object({ status: z.enum(['RESOLVED', 'DISMISSED']), note: texto(5, 500) })
  .strict();

