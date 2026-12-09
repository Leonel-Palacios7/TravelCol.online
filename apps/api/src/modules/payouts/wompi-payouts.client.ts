import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';

/** Transacción de dispersión tal como la pide la API de Pagos a terceros de Wompi (montos en centavos). */
export interface PayoutTx {
  legalIdType: string;
  legalId: string;
  bankId: string;
  accountType: string;
  accountNumber: string;
  name: string;
  email: string;
  amount: number;
  personType: string;
  reference: string;
  description?: string;
}

/**
 * Cliente mínimo (fetch, sin dependencias) de la API pública "Pagos a terceros" de Wompi.
 * Autenticación con los encabezados x-api-key y user-principal-id; cada lote lleva idempotency-key.
 */
@Injectable()
export class WompiPayoutsClient {
  private readonly logger = new Logger('WompiPayouts');
  private banks: { at: number; byAch: Map<string, string> } | null = null;
  private account: string | null = null;

  configured() {
    const e = env();
    return !!(e.WOMPI_PAYOUTS_API_KEY && e.WOMPI_PAYOUTS_USER_ID);
  }

  private base() {
    return env().WOMPI_PAYOUTS_ENV === 'PRODUCTION' ? 'https://api.payouts.wompi.co/v1' : 'https://api.sandbox.payouts.wompi.co/v1';
  }

  private async call<T>(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
    const e = env();
    const res = await fetch(`${this.base()}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        'x-api-key': e.WOMPI_PAYOUTS_API_KEY,
        'user-principal-id': e.WOMPI_PAYOUTS_USER_ID,
        'content-type': 'application/json',
        ...(init.idempotencyKey ? { 'idempotency-key': init.idempotencyKey } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: unknown; message?: string; code?: string };
    if (!res.ok) {
      const msg = `${res.status} ${json.code ?? ''} ${json.message ?? ''}`.trim();
      this.logger.warn(`Wompi payouts ${path}: ${msg}`);
      throw new Error(msg.slice(0, 280));
    }
    return json.data as T;
  }

  /** bankId (UUID) de Wompi a partir del código ACH (1507 Nequi, 1551 Daviplata, 1007 Bancolombia…). */
  async bankId(achCode: string) {
    if (!this.banks || Date.now() - this.banks.at > 6 * 3_600_000) {
      const list = await this.call<Array<{ id: string; achCode: number | string }>>('/banks');
      this.banks = { at: Date.now(), byAch: new Map(list.map((b) => [String(b.achCode), b.id])) };
    }
    const id = this.banks.byAch.get(achCode);
    if (!id) throw new Error(`Wompi no reconoce el banco con código ${achCode}`);
    return id;
  }

  async sourceAccount() {
    if (env().WOMPI_PAYOUTS_ACCOUNT_ID) return env().WOMPI_PAYOUTS_ACCOUNT_ID;
    if (this.account) return this.account;
    const list = await this.call<Array<{ id: string; status: string }>>('/accounts');
    const active = list.find((a) => a.status === 'ACTIVE') ?? list[0];
    if (!active) throw new Error('No hay cuenta origen activa en Wompi');
    this.account = active.id;
    return active.id;
  }

  /** Crea un lote inmediato con una transacción. La referencia del lote sirve también de llave de idempotencia. */
  async createPayout(reference: string, tx: PayoutTx) {
    const body = {
      reference,
      accountId: await this.sourceAccount(),
      paymentType: 'PROVIDERS',
      transactions: [tx],
    };
    const data = await this.call<{ payoutId: string; success?: number; failed?: number }>('/payouts', { method: 'POST', body, idempotencyKey: reference });
    return { payoutId: data.payoutId, failed: (data.failed ?? 0) > 0 };
  }

  /** Estado de la (única) transacción del lote: PENDING, APPROVED, CANCELLED, FAILED… */
  async transactionStatus(payoutId: string) {
    type T = { id: string; status: string; failureReason?: string | null };
    const raw = await this.call<T[] | { items?: T[]; data?: T[] }>(`/payouts/${encodeURIComponent(payoutId)}/transactions`);
    const list = Array.isArray(raw) ? raw : (raw?.items ?? raw?.data ?? []);
    const t = list[0];
    return t ? { id: t.id, status: t.status, failureReason: t.failureReason ?? null } : null;
  }
}
