import { createHash, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { env } from '../../config/env';

export interface WompiBank {
  id: string;
  name: string;
}

export interface PayoutTransactionInput {
  legalIdType: string;
  legalId: string;
  bankId: string;
  accountType: string;
  accountNumber: string;
  name: string;
  email: string;
  amountInCents: number;
  reference: string;
}

/** Evento de Pagos a terceros: payout.updated o transaction.updated. */
export interface WompiPayoutEvent {
  event: string;
  data: {
    payout?: { id: string; reference?: string; status: string };
    transaction?: { id: string; payoutId: string; status: string; failureReason?: { code?: string; message?: string } | null };
  };
  signature?: { properties: string[]; checksum: string };
  timestamp: number;
}

/**
 * Cliente de Wompi Pagos a terceros (https://docs.wompi.co/en/docs/colombia/crea-tu-primer-lote/).
 * Autenticación con los encabezados x-api-key y user-principal-id; cada lote lleva idempotency-key,
 * así un reintento tras un corte de red no duplica la transferencia.
 */
@Injectable()
export class WompiPayoutsClient {
  get configured() {
    const e = env();
    return e.PAYOUTS_DRIVER === 'wompi' && !!(e.WOMPI_PAYOUTS_API_KEY && e.WOMPI_PAYOUTS_PRINCIPAL_ID && e.WOMPI_PAYOUTS_ACCOUNT_ID);
  }

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    const e = env();
    const res = await fetch(`${e.WOMPI_PAYOUTS_API_URL}${path}`, {
      method,
      headers: {
        'x-api-key': e.WOMPI_PAYOUTS_API_KEY,
        'user-principal-id': e.WOMPI_PAYOUTS_PRINCIPAL_ID,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    if (!res.ok) {
      // Solo el código y el mensaje de Wompi: nunca se registran los datos de la cuenta.
      let detail = '';
      try {
        const j = JSON.parse(text) as { code?: string; message?: string };
        detail = [j.code, j.message].filter(Boolean).join(': ');
      } catch {
        detail = text.slice(0, 120);
      }
      throw new Error(`Wompi Pagos a terceros respondió ${res.status}${detail ? ` (${detail})` : ''}`);
    }
    return (text ? JSON.parse(text) : {}) as T;
  }

  /** Bancos y billeteras habilitados (Nequi, Daviplata…), con el id que exige cada transferencia. */
  async banks(): Promise<WompiBank[]> {
    const r = await this.call<{ data?: Array<{ id: string; name?: string; bankName?: string }> } | Array<{ id: string; name?: string; bankName?: string }>>('GET', '/banks');
    const list = Array.isArray(r) ? r : (r.data ?? []);
    return list.map((b) => ({ id: String(b.id), name: String(b.name ?? b.bankName ?? '') })).filter((b) => b.id && b.name);
  }

  /** Crea un lote con una sola transferencia. Devuelve el id del lote en Wompi. */
  async createPayout(reference: string, tx: PayoutTransactionInput, idempotencyKey: string): Promise<{ id: string }> {
    const { amountInCents, ...rest } = tx;
    const r = await this.call<{ data?: { id?: string }; id?: string }>(
      'POST',
      '/payouts',
      {
        reference,
        accountId: env().WOMPI_PAYOUTS_ACCOUNT_ID,
        paymentType: 'PROVIDERS',
        transactions: [{ ...rest, amount: amountInCents }],
      },
      idempotencyKey,
    );
    const id = r.data?.id ?? r.id;
    if (!id) throw new Error('Wompi no devolvió el id del lote');
    return { id: String(id) };
  }

  /**
   * Verifica la firma: valores de signature.properties en orden + timestamp + secreto, en SHA-256.
   * La lista de propiedades viene en cada evento y puede cambiar: no se fija en el código.
   */
  verifyEvent(event: WompiPayoutEvent, headerChecksum?: string): boolean {
    const secret = env().WOMPI_PAYOUTS_EVENTS_SECRET;
    const sig = event?.signature;
    if (!secret || !sig || !Array.isArray(sig.properties) || typeof event.timestamp !== 'number') return false;
    const values = sig.properties.map((path) => {
      const v = path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), event.data);
      return v === undefined || v === null ? '' : String(v);
    });
    const expected = createHash('sha256').update(values.join('') + String(event.timestamp) + secret).digest('hex');
    const given = String(headerChecksum || sig.checksum || '').toLowerCase();
    if (given.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
  }
}
