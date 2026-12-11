'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { TRIP_MAX_DIAS } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { useTr } from '@/lib/i18n/cliente';
import type { Trip } from '@/lib/viajes';

/** Formulario para crear un plan de viaje; al guardarlo abre el editor. */
export function NuevoViaje({ municipios }: { municipios: Array<{ slug: string; name: string }> }) {
  const tr = useTr();
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError(null);
    try {
      const t = await api<Trip>('/me/trips', {
        body: { title: String(f.get('title') ?? ''), destination: String(f.get('destination') ?? '') || undefined, startDate: String(f.get('startDate') ?? ''), days: Number(f.get('days') ?? 2) },
      });
      router.push(`/cuenta/viajes/${t.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : tr('No pudimos crear el plan. Intenta de nuevo.', 'We could not create the plan. Try again.'));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={crear} className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4" data-testid="nuevo-viaje">
      <label className="sm:col-span-2">
        <span className="label">{tr('Nombre del viaje', 'Trip name')}</span>
        <input name="title" required minLength={3} maxLength={80} className="input" placeholder={tr('Ej.: Puente festivo en Villeta', 'E.g.: Long weekend in Villeta')} />
      </label>
      <label>
        <span className="label">{tr('Municipio', 'Town')}</span>
        <select name="destination" className="input" defaultValue="">
          <option value="">{tr('Varios o sin definir', 'Several or undecided')}</option>
          {municipios.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          <span className="label">{tr('Desde', 'From')}</span>
          <input name="startDate" type="date" className="input" />
        </label>
        <label>
          <span className="label">{tr('Días', 'Days')}</span>
          <input name="days" type="number" min={1} max={TRIP_MAX_DIAS} defaultValue={2} required className="input" />
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-coral-600 sm:col-span-2 lg:col-span-4">{error}</p>}
      <div className="sm:col-span-2 lg:col-span-4">
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5" disabled={enviando}>
          <Plus className="h-4 w-4" aria-hidden />{enviando ? tr('Creando…', 'Creating…') : tr('Crear plan de viaje', 'Create trip plan')}
        </button>
      </div>
    </form>
  );
}
