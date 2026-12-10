'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { Loader2, Percent, Tag, X } from 'lucide-react';
import { addDays, discounted, PROMO_MAX_DAYS, PROMO_MAX_PERCENT, PROMO_MIN_PERCENT, todayInBogota } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import { hastaTexto, InsigniaOferta } from './Oferta';

/** Día "AAAA-MM-DD" en Colombia de una fecha ISO. */
const diaBogota = (iso: string) => todayInBogota(new Date(iso));

/**
 * Crea, cambia o termina la oferta de una experiencia o habitación. El precio con descuento se
 * cobra en las reservas nuevas; las ya hechas conservan su precio.
 */
export function EditorOferta({
  endpoint,
  precioCop,
  actual,
  unidad = 'por persona',
}: {
  /** URL de la API para PUT (crear/cambiar) y DELETE (terminar). */
  endpoint: string;
  precioCop: number;
  actual: { percent: number; endsAt: string } | null;
  unidad?: string;
}) {
  const tr = useTr();
  const router = useRouter();
  const [ahora] = useState(() => Date.now());
  const hoy = todayInBogota(new Date(ahora));
  const vigente = actual && new Date(actual.endsAt).getTime() > ahora ? actual : null;
  const [percent, setPercent] = useState(String(vigente?.percent ?? 15));
  const [endsOn, setEndsOn] = useState(vigente ? diaBogota(vigente.endsAt) : addDays(hoy, 14));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const pct = Number(percent);
  const valido = Number.isInteger(pct) && pct >= PROMO_MIN_PERCENT && pct <= PROMO_MAX_PERCENT;

  async function enviar(method: 'PUT' | 'DELETE') {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await api(endpoint, method === 'PUT' ? { method, body: { percent: pct, endsOn } } : { method });
      setOk(method === 'PUT' ? 'Oferta guardada. Ya se ve en las tarjetas y en Ofertas.' : tr("Oferta terminada. Las reservas nuevas vuelven al precio normal.", "Offer ended. New bookings return to the regular price."));
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr("No fue posible guardar la oferta", "We couldn’t save the offer"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-naranja-200 bg-naranja-50/60 p-4" data-testid="editor-oferta">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-selva-900"><Tag className="h-4 w-4 text-naranja-600" aria-hidden />{tr("Oferta", "Offer")}</p>
        {vigente ? (
          <span className="flex items-center gap-2 text-xs text-coral-600"><InsigniaOferta percent={vigente.percent} />{hastaTexto(vigente.endsAt)}</span>
        ) : (
          <span className="text-xs text-pizarra">{tr("Sin oferta activa", "No active offer")}</span>
        )}
      </div>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end"
        onSubmit={(e) => { e.preventDefault(); if (valido) void enviar('PUT'); }}
        aria-label={tr("Crear o cambiar la oferta", "Create or change the offer")}
      >
        <div>
          <label className="label" htmlFor={`${endpoint}-pct`}>{tr("Descuento", "Discount")}</label>
          <div className="relative">
            <input id={`${endpoint}-pct`} className="input pr-8" type="number" inputMode="numeric" min={PROMO_MIN_PERCENT} max={PROMO_MAX_PERCENT} value={percent} onChange={(e) => setPercent(e.target.value)} aria-invalid={!valido} />
            <Percent className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-pizarra" aria-hidden />
          </div>
        </div>
        <div>
          <label className="label" htmlFor={`${endpoint}-fin`}>{tr("Termina el", "Ends on")}</label>
          <input id={`${endpoint}-fin`} className="input" type="date" min={hoy} max={addDays(hoy, PROMO_MAX_DAYS)} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary" disabled={busy || !valido}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{vigente ? 'Actualizar' : tr("Activar oferta", "Activate offer")}
        </button>
      </form>
      <p className="mt-2 text-xs text-pizarra">
        {valido
          ? <>{tr("Con", "With")} {pct} {tr("% el precio pasa de", "% the price goes from")} {formatCOP(precioCop)} a <strong className="text-coral-600">{formatCOP(discounted(precioCop, pct))}</strong> {unidad}. </>
          : <>{tr("El descuento va de", "The discount ranges from")} {PROMO_MIN_PERCENT} % a {PROMO_MAX_PERCENT} %. </>}
        {tr("La oferta dura máximo", "The offer lasts at most")} {PROMO_MAX_DAYS} {tr("días y termina a las 11:59 p. m. del día elegido. La vigencia se muestra al viajero.", "days and ends at 11:59 p.m. on the chosen day. The end date is shown to travelers.")}
      </p>
      {vigente && (
        <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-coral-600 hover:underline" disabled={busy} onClick={() => void enviar('DELETE')}>
          <X className="h-3.5 w-3.5" aria-hidden />{tr("Terminar oferta ahora", "End offer now")}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-coral-600">{error}</p>}
      {ok && <p role="status" className="mt-2 text-sm text-selva-700">{ok}</p>}
    </div>
  );
}
