import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { env, simulatorActive } from '../../config/env';
import { integritySignature, type WompiEvent } from '../../domain/wompi-signature';
import { simulatedTransactions, type WompiTransaction } from './wompi.client';
import { PaymentsService } from './payments.service';

/**
 * Pasarela Wompi SIMULADA para desarrollo local (WOMPI_SIMULATOR=true sin llaves). Reproduce los datos
 * de prueba oficiales del Sandbox de Wompi y entra por el MISMO camino que un pago real: un evento
 * transaction.updated firmado que procesa PaymentsService.handleWebhook (experiencias, hospedaje y
 * cuotas de negocios). Nunca mueve dinero y está bloqueada en producción (ver config/env.ts).
 */
export const simulatedPaymentSchema = z
  .object({
    publicKey: z.string().max(80),
    reference: z.string().regex(/^[A-Za-z0-9_-]{4,80}$/),
    amountInCents: z.coerce.number().int().positive().max(100_000_000_000),
    currency: z.literal('COP'),
    signature: z.string().regex(/^[a-f0-9]{64}$/i),
    redirectUrl: z.string().max(500),
    method: z.enum(['CARD', 'NEQUI', 'PSE']),
    cardNumber: z.string().max(30).optional(),
    phone: z.string().max(20).optional(),
    pseBank: z.enum(['APRUEBA', 'RECHAZA']).optional(),
  })
  .strict();
export type SimulatedPaymentInput = z.output<typeof simulatedPaymentSchema>;

/** Reglas del Sandbox de Wompi (docs.wompi.co, "Datos de prueba en Sandbox"). */
export function simulatedOutcome(i: Pick<SimulatedPaymentInput, 'method' | 'cardNumber' | 'phone' | 'pseBank'>): 'APPROVED' | 'DECLINED' | 'ERROR' {
  const digits = (v?: string) => (v ?? '').replace(/\D/g, '');
  if (i.method === 'CARD') {
    if (digits(i.cardNumber) === '4242424242424242') return 'APPROVED';
    if (digits(i.cardNumber) === '4111111111111111') return 'DECLINED';
    return 'ERROR';
  }
  if (i.method === 'NEQUI') {
    if (digits(i.phone) === '3991111111') return 'APPROVED';
    if (digits(i.phone) === '3992222222') return 'DECLINED';
    return 'ERROR';
  }
  return i.pseBank === 'APRUEBA' ? 'APPROVED' : 'DECLINED';
}

const MENSAJES: Record<string, string> = {
  APPROVED: 'Pago aprobado (simulado)',
  DECLINED: 'Pago rechazado por la entidad (simulado)',
  ERROR: 'Datos de prueba no válidos: usa 4242 4242 4242 4242, Nequi 3991111111 o PSE "Banco que aprueba"',
};


@Injectable()
export class WompiSimulatorService {
  private readonly logger = new Logger('WompiSimulador');

  constructor(private readonly payments: PaymentsService) {}

  async pay(input: SimulatedPaymentInput) {
    if (!simulatorActive()) throw new NotFoundException();
    const e = env();
    if (input.publicKey !== e.WOMPI_PUBLIC_KEY) throw new BadRequestException('Llave pública no válida');
    // La firma de integridad impide cambiar el monto o la referencia en el navegador (igual que Wompi).
    const esperada = integritySignature(input.reference, input.amountInCents, input.currency, e.WOMPI_INTEGRITY_SECRET);
    if (!timingSafeEqual(Buffer.from(esperada, 'hex'), Buffer.from(input.signature.toLowerCase(), 'hex'))) {
      throw new BadRequestException('Firma de integridad no válida');
    }
    if (!input.redirectUrl.startsWith(`${e.WEB_URL.replace(/\/$/, '')}/`)) throw new BadRequestException('URL de regreso no válida');

    const status = simulatedOutcome(input);
    const tx: WompiTransaction = {
      id: `sim-${randomUUID().slice(0, 18)}`,
      reference: input.reference,
      status,
      amount_in_cents: input.amountInCents,
      currency: 'COP',
      payment_method_type: input.method,
      status_message: MENSAJES[status],
    };
    simulatedTransactions.set(tx.id, tx);

    const timestamp = Math.floor(Date.now() / 1000);
    const t = tx;
    const checksum = createHash('sha256').update(`${t.id}${t.status}${t.amount_in_cents}${timestamp}${e.WOMPI_EVENTS_SECRET}`).digest('hex');
    const event: WompiEvent = {
      event: 'transaction.updated',
      data: { transaction: { ...tx } },
      environment: 'test',
      signature: { properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'], checksum },
      timestamp,
      sent_at: new Date().toISOString(),
    };
    const r = await this.payments.handleWebhook(event, checksum);
    this.logger.log(`Pago simulado ${input.reference}: ${status} (${r.outcome})`);
    const sep = input.redirectUrl.includes('?') ? '&' : '?';
    return { transactionId: t.id, status, message: MENSAJES[status], redirectUrl: `${input.redirectUrl}${sep}id=${encodeURIComponent(t.id)}&env=test` };
  }
}
