import { z } from 'zod';

/**
 * Convenios con alcaldías (Leonel, 11-dic-2026): licencia anual (Pueblo Seguro, agenda oficial y
 * estadísticas de visitas, con enlace privado de informe) o patrocinio de la guía del municipio
 * («Con el apoyo de…»). Sin precios publicados: se cotizan por municipio.
 */
export const AGREEMENT_KINDS = ['LICENCIA', 'PATROCINIO'] as const;
export type AgreementKind = (typeof AGREEMENT_KINDS)[number];
export const AGREEMENT_KIND_LABELS: Record<AgreementKind, readonly [es: string, en: string]> = {
  LICENCIA: ['Licencia anual', 'Annual license'],
  PATROCINIO: ['Patrocinio', 'Sponsorship'],
};

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (AAAA-MM-DD)');
const vacioANull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

export const agreementCreateSchema = z
  .object({
    kind: z.enum(AGREEMENT_KINDS),
    destination: z.string().regex(/^[a-z0-9-]{2,80}$/, 'Elige el municipio'),
    entityName: z.string().trim().min(3, 'Escribe la entidad').max(160),
    contactName: z.preprocess(vacioANull, z.string().trim().max(120).optional()),
    contactEmail: z.preprocess(vacioANull, z.string().trim().email('Correo inválido').max(254).optional()),
    sponsorName: z.preprocess(vacioANull, z.string().trim().min(2).max(120).optional()),
    sponsorUrl: z.preprocess(vacioANull, z.string().trim().url('Enlace inválido').max(300).refine((u) => /^https:\/\//.test(u), 'Usa un enlace https').optional()),
    startsAt: fecha,
    endsAt: fecha,
    valueCop: z.preprocess(vacioANull, z.coerce.number().int().min(0).max(1_000_000_000).optional()),
    notes: z.preprocess(vacioANull, z.string().trim().max(1000).optional()),
  })
  .strict()
  .refine((v) => v.endsAt > v.startsAt, { path: ['endsAt'], message: 'La fecha final debe ser después de la inicial' })
  .refine((v) => v.kind !== 'PATROCINIO' || !!v.sponsorName, { path: ['sponsorName'], message: 'Escribe el nombre que se mostrará como patrocinador' });
export type AgreementCreateInput = z.input<typeof agreementCreateSchema>;

export const agreementCancelSchema = z.object({ reason: z.string().trim().min(5).max(500) }).strict();
export const agreementReportSchema = z.object({ dias: z.coerce.number().int().refine((n) => [30, 90, 365].includes(n)).default(30) }).strict();
