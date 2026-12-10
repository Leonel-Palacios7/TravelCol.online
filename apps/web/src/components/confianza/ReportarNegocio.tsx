'use client';

import Link from 'next/link';
import { REPORT_REASON_LABELS_EN } from '@travelcol/contracts';
import { useIdioma } from '@/lib/i18n/cliente';
import { useTr } from '@/lib/i18n/cliente';
import { useRef, useState } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { REPORT_REASONS, REPORT_REASON_LABELS } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';

/** Reportar un negocio a la administración (datos falsos, estafa, trato inapropiado…). */
export function ReportarNegocio({ businessId, nombre, loggedIn, next }: { businessId: string; nombre: string; loggedIn: boolean; next: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const tr = useTr();
  const idioma = useIdioma();
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!loggedIn) {
    return (
      <Link href={`/ingresar?next=${encodeURIComponent(next)}`} className="inline-flex items-center gap-1.5 text-xs text-pizarra underline hover:text-coral-600">
        <Flag className="h-3.5 w-3.5" aria-hidden />{tr('Reportar este negocio', 'Report this business')}
      </Link>
    );
  }
  return (
    <>
      <button type="button" onClick={() => { setError(null); ref.current?.showModal(); }} className="inline-flex items-center gap-1.5 text-xs text-pizarra underline hover:text-coral-600">
        <Flag className="h-3.5 w-3.5" aria-hidden />{tr('Reportar este negocio', 'Report this business')}
      </button>
      <dialog ref={ref} aria-labelledby="reporte-titulo" className="m-auto w-[min(92vw,30rem)] rounded-2xl p-0 shadow-2xl backdrop:bg-tinta/50">
        {ok ? (
          <div className="space-y-4 p-6 text-center">
            <p id="reporte-titulo" className="text-lg font-semibold text-selva-900">{tr("Gracias por avisarnos", "Thanks for letting us know")}</p>
            <p className="text-sm text-pizarra">{tr("Revisamos cada reporte. Te contaremos en tus notificaciones qué hicimos.", "We review every report. We’ll tell you in your notifications what we did.")}</p>
            <button type="button" className="btn-primary" onClick={() => ref.current?.close()}>{tr("Cerrar", "Close")}</button>
          </div>
        ) : (
          <form
            className="space-y-4 p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setError(null);
              setEnviando(true);
              try {
                await api(`/businesses/${businessId}/reports`, { body: { reason: f.get('reason'), details: f.get('details') } });
                setOk(true);
              } catch (err) {
                setError(err instanceof ClientApiError ? err.message : tr("No pudimos enviar el reporte", "We couldn’t send the report"));
              } finally {
                setEnviando(false);
              }
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="reporte-titulo" className="text-lg font-semibold text-selva-900">Reportar {nombre}</h2>
              <button type="button" onClick={() => ref.current?.close()} className="grid h-8 w-8 place-items-center rounded-full hover:bg-arena" aria-label={tr("Cerrar", "Close")}><X className="h-4 w-4" aria-hidden /></button>
            </div>
            <div>
              <label htmlFor="reporte-motivo" className="label">{tr("Motivo", "Reason")}</label>
              <select id="reporte-motivo" name="reason" className="input" required defaultValue="">
                <option value="" disabled>{tr("Elige un motivo", "Choose a reason")}</option>
                {REPORT_REASONS.map((r) => <option key={r} value={r}>{idioma === 'en' ? REPORT_REASON_LABELS_EN[r] : REPORT_REASON_LABELS[r]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="reporte-detalle" className="label">{tr("¿Qué pasó?", "What happened?")}</label>
              <textarea id="reporte-detalle" name="details" className="input min-h-28" minLength={10} maxLength={1000} required placeholder={tr("Cuéntanos con detalle: fecha, qué ocurrió y cualquier dato que nos ayude a revisarlo.", "Tell us in detail: date, what happened and anything that helps us review it.")} />
            </div>
            <p className="text-xs text-pizarra">{tr("Si es una emergencia o un delito, comunícate también con la Policía (línea 123).", "If it is an emergency or a crime, also contact the Police (dial 123).")}</p>
            {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => ref.current?.close()}>{tr("Cancelar", "Cancel")}</button>
              <button type="submit" className="btn-danger" disabled={enviando}>{enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Enviar reporte', 'Send report')}</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
