'use client';

import type { CheckoutDto } from '@travelcol/contracts';

/** Lleva al visitante al Web Checkout de Wompi con los parámetros firmados por la API. */
export function redirectToWompi(co: CheckoutDto) {
  const form = document.createElement('form');
  form.method = 'GET';
  form.action = co.checkoutUrl;
  for (const [k, v] of Object.entries(co.params)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export interface PaypalCheckout { orderId: string; approveUrl: string; reference: string; amountUsd: string; copPerUsd: number; totalCop: number }

/** Crea la orden de PayPal en el servidor y lleva al viajero a aprobarla en paypal.com. */
export async function pagarConPaypal(api: <T>(path: string, init?: { body?: unknown; idempotencyKey?: string }) => Promise<T>, tipo: 'experiencia' | 'hospedaje', reservaId: string) {
  const co = await api<PaypalCheckout>('/payments/paypal/orders', { body: { tipo, reservaId }, idempotencyKey: crypto.randomUUID() });
  // Solo se sigue un enlace de PayPal (lo valida también el servidor).
  if (!/^https:\/\/([a-z0-9-]+\.)*paypal\.com\//.test(co.approveUrl)) throw new Error('Enlace de pago no válido');
  window.location.assign(co.approveUrl);
}
