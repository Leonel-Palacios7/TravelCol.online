import { z } from 'zod';
import { BUSINESS_PAYMENT_METHODS } from './enums';

/**
 * Agencia digital de TravelCol: servicios para negocios (fotos, redes, web, Google Maps…).
 * El negocio pide, la administración cotiza, se registra el pago y se entrega.
 */
export const AGENCY_ORDER_STATUSES = ['REQUESTED', 'QUOTED', 'PAID', 'DELIVERED', 'CANCELLED'] as const;
export type AgencyOrderStatus = (typeof AGENCY_ORDER_STATUSES)[number];
export const AGENCY_STATUS_LABELS: Record<AgencyOrderStatus, readonly [es: string, en: string]> = {
  REQUESTED: ['Solicitado', 'Requested'],
  QUOTED: ['Cotizado', 'Quoted'],
  PAID: ['Pagado, en producción', 'Paid, in progress'],
  DELIVERED: ['Entregado', 'Delivered'],
  CANCELLED: ['Cancelado', 'Cancelled'],
};

/** Cotización mínima y máxima (COP) para evitar errores de digitación. */
export const AGENCY_QUOTE_MIN_COP = 10_000;
export const AGENCY_QUOTE_MAX_COP = 50_000_000;

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const opcional = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

export const agencyOrderCreateSchema = z
  .object({
    businessId: z.string().uuid(),
    service: texto(2, 80),
    notes: texto(20, 2000),
  })
  .strict();

export const agencyOrderListSchema = z
  .object({ status: z.enum(AGENCY_ORDER_STATUSES).optional(), page: z.coerce.number().int().min(1).max(500).default(1) })
  .strict();

export const agencyQuoteSchema = z
  .object({
    quoteCop: z.coerce.number().int().min(AGENCY_QUOTE_MIN_COP).max(AGENCY_QUOTE_MAX_COP),
    quoteNotes: opcional(1000),
  })
  .strict();

export const agencyPaySchema = z
  .object({ method: z.enum(BUSINESS_PAYMENT_METHODS), reference: texto(3, 120) })
  .strict();

export const agencyDeliverSchema = z.object({ notes: opcional(1000) }).strict();
export const agencyCancelSchema = z.object({ reason: texto(5, 500) }).strict();
