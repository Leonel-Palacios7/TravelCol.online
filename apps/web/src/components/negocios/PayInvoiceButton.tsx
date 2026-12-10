'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { CreditCard, Loader2 } from 'lucide-react';
import type { CheckoutDto } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { redirectToWompi } from '@/lib/wompi';

/** Genera el enlace de pago de la cuota y lleva al checkout de Wompi (PSE, Nequi, Daviplata o tarjeta). */
export function PayInvoiceButton({ invoiceId, small = false, endpoint, label }: { invoiceId?: string; small?: boolean; endpoint?: string; label?: string }) {
  const tr = useTr();
  label ??= tr("Pagar con Wompi", "Pay with Wompi");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className={small ? 'btn-primary px-3.5 py-1.5 text-xs' : 'btn-primary'}
        disabled={busy}
        onClick={async () => {
          setError(null);
          setBusy(true);
          try {
            redirectToWompi(await api<CheckoutDto>(endpoint ?? `/me/businesses/invoices/${invoiceId}/checkout`, { method: 'POST' }));
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
        {label}
      </button>
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}
