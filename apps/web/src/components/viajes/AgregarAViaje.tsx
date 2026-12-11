'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Route, X } from 'lucide-react';
import type { TripItemKind } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { useTr } from '@/lib/i18n/cliente';
import type { Trip, TripRow } from '@/lib/viajes';
import { cn } from '@/lib/cn';

type Estado = { tipo: 'cerrado' } | { tipo: 'cargando' } | { tipo: 'anonimo' } | { tipo: 'listo'; planes: TripRow[] } | { tipo: 'hecho'; plan: Trip; dia: number };

/**
 * «Añadir a mi viaje» en fichas de experiencias, negocios y eventos. Elige un plan y el día, o crea
 * uno nuevo en el momento. Sin sesión, invita a ingresar y vuelve a la misma ficha.
 */
export function AgregarAViaje({ kind, slug, municipio, nombreMunicipio, className }: { kind: Extract<TripItemKind, 'EXPERIENCE' | 'BUSINESS' | 'EVENT'>; slug: string; municipio?: string; nombreMunicipio?: string; className?: string }) {
  const tr = useTr();
  const pathname = usePathname();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'cerrado' });
  const [planId, setPlanId] = useState<string>('');
  const [dia, setDia] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (estado.tipo !== 'cerrado' && !d.open) d.showModal();
    if (estado.tipo === 'cerrado' && d.open) d.close();
  }, [estado.tipo]);

  async function abrir() {
    setError(null);
    setEstado({ tipo: 'cargando' });
    try {
      const planes = await api<TripRow[]>('/me/trips');
      setPlanId(planes[0]?.id ?? 'nuevo');
      setDia(1);
      setEstado({ tipo: 'listo', planes });
    } catch (e) {
      setEstado(e instanceof ClientApiError && e.status === 401 ? { tipo: 'anonimo' } : { tipo: 'listo', planes: [] });
    }
  }

  async function agregar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      let id = planId;
      if (id === 'nuevo') {
        const titulo = String(new FormData(e.currentTarget).get('titulo') ?? '').trim();
        const nuevo = await api<Trip>('/me/trips', { body: { title: titulo, destination: municipio, days: Math.max(2, dia) } });
        id = nuevo.id;
      }
      const plan = await api<Trip>(`/me/trips/${id}/items`, { body: { kind, ref: slug, day: dia } });
      setEstado({ tipo: 'hecho', plan, dia });
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : tr('No pudimos agregarlo. Intenta de nuevo.', 'We could not add it. Try again.'));
    } finally {
      setEnviando(false);
    }
  }

  const planSel = estado.tipo === 'listo' ? estado.planes.find((p) => p.id === planId) : undefined;
  const maxDias = planSel?.days ?? 14;
  return (
    <>
      <button type="button" onClick={abrir} className={cn('btn-ghost inline-flex items-center gap-1.5', className)} data-testid="agregar-a-viaje">
        <Route className="h-4 w-4" aria-hidden />{tr('Añadir a mi viaje', 'Add to my trip')}
      </button>
      <dialog
        ref={dialogo}
        onClose={() => setEstado({ tipo: 'cerrado' })}
        className="m-auto w-[min(94vw,440px)] rounded-2xl bg-white p-0 text-tinta shadow-xl backdrop:bg-selva-950/50"
        aria-labelledby="titulo-agregar-viaje"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="titulo-agregar-viaje" className="font-display text-lg text-selva-900">{tr('Añadir a mi viaje', 'Add to my trip')}</h2>
            <button type="button" onClick={() => setEstado({ tipo: 'cerrado' })} aria-label={tr('Cerrar', 'Close')} className="rounded-full p-1 hover:bg-crema"><X className="h-4 w-4" aria-hidden /></button>
          </div>
          {estado.tipo === 'cargando' && <p className="mt-4 text-sm text-pizarra">{tr('Cargando tus planes…', 'Loading your plans…')}</p>}
          {estado.tipo === 'anonimo' && (
            <div className="mt-4 space-y-3 text-sm">
              <p>{tr('Ingresa para guardar tu itinerario en tu cuenta y verlo desde cualquier dispositivo.', 'Sign in to save your itinerary in your account and see it from any device.')}</p>
              <Link href={`/ingresar?next=${encodeURIComponent(pathname)}`} className="btn-primary">{tr('Ingresar', 'Sign in')}</Link>
            </div>
          )}
          {estado.tipo === 'listo' && (
            <form onSubmit={agregar} className="mt-4 space-y-4">
              <label className="block">
                <span className="label">{tr('Plan de viaje', 'Trip plan')}</span>
                <select className="input" value={planId} onChange={(e) => { setPlanId(e.target.value); setDia(1); }} data-testid="elegir-plan">
                  {estado.planes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  <option value="nuevo">{tr('+ Crear un plan nuevo', '+ Create a new plan')}</option>
                </select>
              </label>
              {planId === 'nuevo' && (
                <label className="block">
                  <span className="label">{tr('Nombre del plan', 'Plan name')}</span>
                  <input name="titulo" required minLength={3} maxLength={80} className="input" defaultValue={nombreMunicipio ? tr(`Viaje a ${nombreMunicipio}`, `Trip to ${nombreMunicipio}`) : ''} />
                </label>
              )}
              <label className="block">
                <span className="label">{tr('Día', 'Day')}</span>
                <select className="input" value={dia} onChange={(e) => setDia(Number(e.target.value))} data-testid="elegir-dia">
                  {Array.from({ length: maxDias }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{tr(`Día ${d}`, `Day ${d}`)}</option>)}
                </select>
              </label>
              {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
              <button type="submit" className="btn-primary w-full" disabled={enviando}>{enviando ? tr('Agregando…', 'Adding…') : tr('Agregar', 'Add')}</button>
            </form>
          )}
          {estado.tipo === 'hecho' && (
            <div className="mt-4 space-y-3 text-sm" role="status">
              <p className="flex items-center gap-2 font-semibold text-selva-800"><Check className="h-4 w-4" aria-hidden />{tr(`Agregado al día ${estado.dia} de «${estado.plan.title}».`, `Added to day ${estado.dia} of “${estado.plan.title}”.`)}</p>
              <Link href={`/cuenta/viajes/${estado.plan.id}`} className="btn-primary" data-testid="ver-plan">{tr('Ver mi plan', 'See my plan')}</Link>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
