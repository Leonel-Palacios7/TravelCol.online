'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { Check, Loader2 } from 'lucide-react';
import { CANCELLATION_POLICIES, describeCancellationPolicy } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';

type Politica = (typeof CANCELLATION_POLICIES)[number];
const NOMBRE: Record<Politica, string> = { FLEXIBLE: 'Flexible', MODERATE: 'Moderada', STRICT: 'Estricta' };

/** El hotel elige su política de cancelación. Aplica a las reservas nuevas; las hechas conservan la suya. */
export function PoliticaCancelacion({ businessId, actual }: { businessId: string; actual: Politica }) {
  const tr = useTr();
  const [valor, setValor] = useState<Politica>(actual);
  const [guardada, setGuardada] = useState<Politica>(actual);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          await api(`/me/businesses/${businessId}/lodging-policy`, { method: 'PUT', body: { policy: valor } });
          setGuardada(valor);
          setMsg({ ok: true, text: tr("Política guardada. Aplica a las reservas nuevas.", "Policy saved. It applies to new bookings.") });
        } catch (err) {
          setMsg({ ok: false, text: err instanceof ClientApiError ? err.message : tr("No se pudo guardar", "It couldn’t be saved") });
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="label">{tr("Política de cancelación", "Cancellation policy")}</legend>
        <div className="grid gap-2 md:grid-cols-3">
          {CANCELLATION_POLICIES.map((p) => (
            <label key={p} className={cn('cursor-pointer rounded-xl border p-3 text-sm transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-miel-300/60', valor === p ? 'border-naranja-500 bg-naranja-50' : 'border-selva-900/10 hover:border-naranja-300')}>
              <input type="radio" name="politica" value={p} checked={valor === p} onChange={() => setValor(p)} className="sr-only" />
              <span className="flex items-center gap-1.5 font-semibold text-selva-900">{valor === p && <Check className="h-4 w-4 text-naranja-600" aria-hidden />}{NOMBRE[p]}</span>
              <span className="mt-1 block text-xs text-pizarra">{describeCancellationPolicy(p)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-xs text-pizarra">{tr("La anticipación se cuenta hasta las 3:00 p. m. del día de llegada. Lo que no se devuelve al huésped te lo transferimos, menos el costo de Wompi.", "Notice is counted up to 3:00 p.m. on the arrival day. Whatever isn’t refunded to the guest is transferred to you, minus Wompi’s fee.")}</p>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={cn('text-sm', msg.ok ? 'text-selva-700' : 'text-coral-600')}>{msg.text}</p>}
      <button type="submit" className="btn-primary" disabled={busy || valor === guardada}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Guardar política", "Save policy")}</button>
    </form>
  );
}
