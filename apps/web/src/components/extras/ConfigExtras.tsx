'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { EXTRA_LABELS, EXTRA_PRECIOS, EXTRA_TYPES, extraConfigSchema, type ExtraConfig } from '@travelcol/contracts';
import { useTr } from '@/lib/i18n/cliente';
import { api, ClientApiError } from '@/lib/api-client';
import { FormAlert } from '@/components/forms/Field';

/** Precios de los extras y cupos por semana de las vitrinas (solo administración). */
export function ConfigExtras({ inicial, editable }: { inicial: ExtraConfig; editable: boolean }) {
  const tr = useTr();
  const router = useRouter();
  const uid = useId();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [ok, setOk] = useState(false);

  async function guardar(form: HTMLFormElement) {
    setError(null);
    setOk(false);
    const fd = new FormData(form);
    const datos = { precios: Object.fromEntries(EXTRA_TYPES.map((t) => [t, fd.get(t)])), cupos: fd.get('cupos') };
    const r = extraConfigSchema.safeParse(datos);
    if (!r.success) {
      setError(tr('Revisa los valores: cada precio desde $1.000 y de 1 a 30 cupos.', 'Check the values: each price from $1,000 and 1 to 30 spots.'));
      return;
    }
    setGuardando(true);
    try {
      await api('/admin/extras/config', { method: 'PUT', body: r.data });
      setOk(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr('No fue posible guardar.', 'We couldn’t save.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form noValidate className="card mb-6 space-y-4 p-5" data-testid="config-extras" onSubmit={(e) => { e.preventDefault(); void guardar(e.currentTarget); }}>
      <h2 className="font-semibold text-selva-900">{tr('Precios y cupos', 'Prices and spots')}</h2>
      {error && <FormAlert>{error}</FormAlert>}
      {ok && <p className="flex items-center gap-2 text-sm text-selva-800" role="status"><CheckCircle2 className="h-4 w-4" aria-hidden />{tr('Guardado. Aplica a las solicitudes nuevas.', 'Saved. Applies to new requests.')}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {EXTRA_TYPES.map((t) => (
          <label key={t} htmlFor={`${uid}-${t}`} className="text-sm">
            <span className="mb-1 block font-medium text-selva-900">{tr(EXTRA_LABELS[t])} <span className="text-pizarra">({EXTRA_PRECIOS[t].porSemana ? tr('por semana', 'per week') : tr('único', 'one-time')})</span></span>
            <input id={`${uid}-${t}`} name={t} type="number" min={1000} step={1000} className="input" defaultValue={inicial.precios[t]} disabled={!editable} data-testid={`precio-${t}`} />
          </label>
        ))}
        <label htmlFor={`${uid}-cupos`} className="text-sm">
          <span className="mb-1 block font-medium text-selva-900">{tr('Cupos por vitrina, semana y municipio', 'Spots per showcase, week and town')}</span>
          <input id={`${uid}-cupos`} name="cupos" type="number" min={1} max={30} className="input" defaultValue={inicial.cupos} disabled={!editable} data-testid="cupos-vitrina" />
        </label>
      </div>
      {editable ? (
        <button type="submit" className="btn-primary" disabled={guardando} data-testid="guardar-config-extras">{guardando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr('Guardar precios', 'Save prices')}</button>
      ) : (
        <p className="text-xs text-pizarra">{tr('Solo la administración cambia precios y cupos.', 'Only admins change prices and spots.')}</p>
      )}
    </form>
  );
}
