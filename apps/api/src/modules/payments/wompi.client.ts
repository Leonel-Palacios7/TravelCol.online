import { Injectable, Logger } from '@nestjs/common';
import { env, simulatorActive } from '../../config/env';

export interface WompiTransaction {
  id: string;
  status: string;
  reference: string;
  amount_in_cents: number;
  currency: string;
  payment_method_type?: string;
  status_message?: string | null;
}

/** Transacciones de la pasarela simulada local (WOMPI_SIMULATOR), en memoria. */
export const simulatedTransactions = new Map<string, WompiTransaction>();

/**
 * Cliente mínimo de la API de Wompi (consulta de transacciones desde el backend).
 * Nunca se usa desde el navegador; la llave privada no sale del servidor.
 */
@Injectable()
export class WompiClient {
  private readonly logger = new Logger('Wompi');

  async getTransaction(transactionId: string): Promise<WompiTransaction | null> {
    if (!/^[A-Za-z0-9-]{3,64}$/.test(transactionId)) return null;
    if (simulatorActive()) return simulatedTransactions.get(transactionId) ?? null;
    const url = `${env().WOMPI_API_URL}/transactions/${encodeURIComponent(transactionId)}`;
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${env().WOMPI_PRIVATE_KEY}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        this.logger.warn(`Consulta de transacción ${transactionId} respondió ${res.status}`);
        return null;
      }
      const body = (await res.json()) as { data?: WompiTransaction };
      return body.data ?? null;
    } catch (e) {
      this.logger.warn(`No fue posible consultar la transacción ${transactionId}: ${(e as Error).message}`);
      return null;
    }
  }

  /**
   * Busca las transacciones de una referencia (GET /transactions?reference=…, con llave privada).
   * Se usa en la conciliación automática cuando el webhook no llegó. Devuelve la más reciente.
   */
  async findByReference(reference: string): Promise<WompiTransaction | null> {
    if (!/^[A-Za-z0-9_-]{3,64}$/.test(reference)) return null;
    if (simulatorActive()) {
      return [...simulatedTransactions.values()].reverse().find((t) => t.reference === reference) ?? null;
    }
    const url = `${env().WOMPI_API_URL}/transactions?reference=${encodeURIComponent(reference)}`;
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${env().WOMPI_PRIVATE_KEY}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        this.logger.warn(`Búsqueda por referencia ${reference} respondió ${res.status}`);
        return null;
      }
      const body = (await res.json()) as { data?: WompiTransaction[] | WompiTransaction };
      const list = Array.isArray(body.data) ? body.data : body.data ? [body.data] : [];
      return list.find((t) => t.reference === reference) ?? null;
    } catch (e) {
      this.logger.warn(`No fue posible buscar la referencia ${reference}: ${(e as Error).message}`);
      return null;
    }
  }
}
