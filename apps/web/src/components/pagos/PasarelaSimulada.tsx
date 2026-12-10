'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { CreditCard, Landmark, Loader2, Smartphone } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';

type Metodo = 'CARD' | 'NEQUI' | 'PSE';
interface Datos { publicKey: string; reference: string; amountInCents: number; currency: string; signature: string; redirectUrl: string }

const METODOS: Array<{ id: Metodo; nombre: string; Icono: typeof CreditCard }> = [
  { id: 'CARD', nombre: 'Tarjeta', Icono: CreditCard },
  { id: 'NEQUI', nombre: 'Nequi', Icono: Smartphone },
  { id: 'PSE', nombre: 'PSE', Icono: Landmark },
];

/** Formulario de la pasarela simulada con los datos de prueba oficiales del Sandbox de Wompi. */
export function PasarelaSimulada({ datos }: { datos: Datos }) {
  const [metodo, setMetodo] = useState<Metodo>('CARD');
  const tr = useTr();
  const [tarjeta, setTarjeta] = useState('4242 4242 4242 4242');
  const [celular, setCelular] = useState('3991111111');
  const [banco, setBanco] = useState<'APRUEBA' | 'RECHAZA'>('APRUEBA');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ status: string; message: string; redirectUrl: string }>('/payments/simulador', {
        body: { ...datos, method: metodo, cardNumber: metodo === 'CARD' ? tarjeta : undefined, phone: metodo === 'NEQUI' ? celular : undefined, pseBank: metodo === 'PSE' ? banco : undefined },
      });
      // Igual que Wompi: vuelve a la página de la reserva, que consulta el estado en el servidor.
      window.location.assign(r.redirectUrl);
    } catch (ex) {
      setError(ex instanceof ClientApiError && ex.status === 404 ? tr("La pasarela de prueba no está activa en este entorno (WOMPI_SIMULATOR).", "The test gateway is not enabled in this environment (WOMPI_SIMULATOR).") : (ex as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={pagar} className="mt-5 space-y-4" aria-label={tr("Pagar en la pasarela de prueba", "Pay on the test gateway")}>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={tr("Medio de pago", "Payment method")}>
        {METODOS.map(({ id, nombre, Icono }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={metodo === id}
            onClick={() => setMetodo(id)}
            className={cn('flex flex-col items-center gap-1 rounded-xl border px-3 py-3 text-sm font-semibold transition', metodo === id ? 'border-naranja-500 bg-naranja-50 text-selva-900' : 'border-selva-900/15 text-pizarra hover:border-naranja-300')}
          >
            <Icono className="h-5 w-5" aria-hidden />{tr(nombre, nombre === 'Tarjeta' ? 'Card' : nombre)}
          </button>
        ))}
      </div>

      {metodo === 'CARD' && (
        <div className="grid gap-3 sm:grid-cols-[1fr_90px_80px]">
          <div>
            <label htmlFor="sim-tarjeta" className="label">{tr("Número de tarjeta", "Card number")}</label>
            <input id="sim-tarjeta" className="input font-mono" inputMode="numeric" value={tarjeta} onChange={(e) => setTarjeta(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="sim-vence" className="label">{tr("Vence", "Expires")}</label>
            <input id="sim-vence" className="input" defaultValue="12/29" />
          </div>
          <div>
            <label htmlFor="sim-cvc" className="label">CVC</label>
            <input id="sim-cvc" className="input" defaultValue="123" />
          </div>
          <p className="text-xs text-pizarra sm:col-span-3">{tr("4242 4242 4242 4242 aprueba · 4111 1111 1111 1111 rechaza.", "4242 4242 4242 4242 approves · 4111 1111 1111 1111 declines.")}</p>
        </div>
      )}
      {metodo === 'NEQUI' && (
        <div>
          <label htmlFor="sim-nequi" className="label">{tr("Celular Nequi", "Nequi mobile")}</label>
          <input id="sim-nequi" className="input" inputMode="numeric" value={celular} onChange={(e) => setCelular(e.target.value)} required />
          <p className="mt-1 text-xs text-pizarra">{tr("3991111111 aprueba · 3992222222 rechaza.", "3991111111 approves · 3992222222 declines.")}</p>
        </div>
      )}
      {metodo === 'PSE' && (
        <div>
          <label htmlFor="sim-banco" className="label">{tr("Banco", "Bank")}</label>
          <select id="sim-banco" className="input" value={banco} onChange={(e) => setBanco(e.target.value as 'APRUEBA' | 'RECHAZA')}>
            <option value="APRUEBA">{tr("Banco que aprueba", "Bank that approves")}</option>
            <option value="RECHAZA">{tr("Banco que rechaza", "Bank that declines")}</option>
          </select>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Pagar (prueba)', 'Pay (test)')}
      </button>
    </form>
  );
}
