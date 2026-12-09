import type { WompiTransaction } from './wompi.client';

/**
 * SOLO DESARROLLO: transacciones creadas por el simulador de pagos, en memoria, para que la
 * reconciliación (sync) las encuentre igual que encontraría una transacción real de Wompi.
 */
const store = new Map<string, WompiTransaction>();

export function rememberSimulated(t: WompiTransaction) {
  if (store.size > 500) store.delete(store.keys().next().value!);
  store.set(t.id, t);
}

export function findSimulated(id: string): WompiTransaction | null {
  return store.get(id) ?? null;
}
