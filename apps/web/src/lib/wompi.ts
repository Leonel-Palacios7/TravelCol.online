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
