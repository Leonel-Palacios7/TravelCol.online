'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/api-client';

/** Botón para pagar una cuota con PayPal: crea la orden en el servidor y lleva a PayPal a aprobarla. */
export function PayPalInvoiceButton({ invoiceId }: { invoiceId: string }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc439] px-3.5 py-1.5 text-xs font-bold text-[#003087] transition hover:brightness-95 disabled:opacity-60"
        onClick={async () => {
          setError(null);
          setBusy(true);
          try {
            const r = await api<{ approveUrl: string }>(`/me/businesses/invoices/${invoiceId}/paypal`, { method: 'POST' });
            const url = new URL(r.approveUrl);
            if (!/(^|\.)paypal\.com$/.test(url.hostname)) throw new Error('Respuesta de pago no válida');
            window.location.assign(url.toString());
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {t('Pagar con')} <span className="italic">PayPal</span>
      </button>
      {error && <p role="alert" className="field-error max-w-56 text-right">{error}</p>}
    </div>
  );
}

/**
 * Al volver de PayPal (?paypal=1&token=ORDEN) captura el pago en el servidor una sola vez
 * y muestra el resultado. El servidor verifica importe y moneda antes de dar la cuota por pagada.
 */
export function PayPalRetorno() {
  const t = useT();
  const sp = useSearchParams();
  const router = useRouter();
  const hecho = useRef(false);
  const token = sp.get('paypal') === '1' ? sp.get('token') : null;
  const cancelado = sp.get('paypal') === 'cancelado';
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error' | 'cargando'; texto: string } | null>(
    token ? { tipo: 'cargando', texto: 'Confirmando tu pago con PayPal…' } : null,
  );
  useEffect(() => {
    if (!token || hecho.current) return;
    hecho.current = true;
    api('/me/businesses/invoices/paypal/capture', { method: 'POST', body: { orderId: token } })
      .then(() => {
        setEstado({ tipo: 'ok', texto: '¡Pago recibido! Te enviamos el comprobante a tu correo.' });
        router.replace('/cuenta/negocios');
        router.refresh();
      })
      .catch((e: Error) => setEstado({ tipo: 'error', texto: e.message }));
  }, [token, router]);
  if (cancelado && !estado) return <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">{t('Cancelaste el pago en PayPal. No se hizo ningún cobro.')}</p>;
  if (!estado) return null;
  return (
    <p
      role="status"
      className={
        estado.tipo === 'ok'
          ? 'mb-4 rounded-xl bg-selva-50 px-4 py-3 text-sm font-medium text-selva-900'
          : estado.tipo === 'error'
            ? 'mb-4 rounded-xl bg-coral-600/10 px-4 py-3 text-sm text-coral-600'
            : 'mb-4 flex items-center gap-2 rounded-xl bg-crema px-4 py-3 text-sm'
      }
    >
      {estado.tipo === 'cargando' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {estado.texto}
    </p>
  );
}
