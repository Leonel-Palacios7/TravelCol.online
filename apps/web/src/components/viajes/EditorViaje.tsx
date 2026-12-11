'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, CalendarPlus, Clock, ExternalLink, MapPin, Plus, Printer, StickyNote, Trash2 } from 'lucide-react';
import { TRIP_MAX_DIAS } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { useIdioma, useTr } from '@/lib/i18n/cliente';
import { enlaceParada, fechaDelDia, icsDelViaje, TIPO_PARADA, type Trip } from '@/lib/viajes';
import { cn } from '@/lib/cn';

/**
 * Editor del itinerario: días en columnas, paradas con hora y nota, mover entre días o dentro del día,
 * agregar sitios y notas propias, exportar al calendario (.ics) e imprimir. Todo se guarda en la cuenta.
 */
export function EditorViaje({ inicial }: { inicial: Trip }) {
  const tr = useTr();
  const idioma = useIdioma();
  const router = useRouter();
  const [t, setT] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function llamar(path: string, init: { method?: string; body?: unknown } = {}) {
    setOcupado(true);
    setError(null);
    try {
      const nuevo = await api<Trip>(path, init);
      setT(nuevo);
      return true;
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr('No pudimos guardar el cambio. Intenta de nuevo.', 'We could not save the change. Try again.'));
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const fmtDia = (ymd: string) =>
    new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${ymd}T12:00:00Z`));

  function exportarIcs() {
    const ics = icsDelViaje(t, window.location.origin);
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${t.title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'viaje'}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function agregar(e: React.FormEvent<HTMLFormElement>, day: number) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await llamar(`/me/trips/${t.id}/items`, {
      body: { kind: String(f.get('kind')), title: String(f.get('title') ?? ''), day, time: String(f.get('time') ?? ''), note: String(f.get('note') ?? '') || undefined },
    });
    if (ok) form.reset();
  }

  async function borrarPlan() {
    if (!window.confirm(tr('¿Borrar este plan de viaje? No se puede deshacer.', 'Delete this trip plan? This cannot be undone.'))) return;
    setOcupado(true);
    try {
      await api(`/me/trips/${t.id}`, { method: 'DELETE' });
      router.push('/cuenta/viajes');
      router.refresh();
    } catch {
      setOcupado(false);
      setError(tr('No pudimos borrar el plan.', 'We could not delete the plan.'));
    }
  }

  const dias = Array.from({ length: t.days }, (_, i) => i + 1);
  return (
    <div className="space-y-6" data-testid="editor-viaje" aria-busy={ocupado}>
      <section className="card grid gap-4 p-5 sm:grid-cols-[1fr_auto_auto] print:hidden">
        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void llamar(`/me/trips/${t.id}`, { method: 'PATCH', body: { title: String(f.get('title')), startDate: String(f.get('startDate') ?? ''), days: Number(f.get('days')) } });
          }}
        >
          <label>
            <span className="label">{tr('Nombre', 'Name')}</span>
            <input name="title" defaultValue={t.title} required minLength={3} maxLength={80} className="input" />
          </label>
          <label>
            <span className="label">{tr('Desde', 'From')}</span>
            <input name="startDate" type="date" defaultValue={t.startDate ?? ''} className="input" />
          </label>
          <label>
            <span className="label">{tr('Días', 'Days')}</span>
            <span className="flex gap-2">
              <input name="days" type="number" min={1} max={TRIP_MAX_DIAS} defaultValue={t.days} required className="input" />
              <button type="submit" className="btn-ghost" disabled={ocupado}>{tr('Guardar', 'Save')}</button>
            </span>
          </label>
        </form>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" onClick={exportarIcs} disabled={!t.startDate || !t.items.length} className="btn-ghost inline-flex items-center gap-1.5" data-testid="exportar-ics" title={t.startDate ? undefined : tr('Pon la fecha de inicio para exportar', 'Set a start date to export')}>
            <CalendarPlus className="h-4 w-4" aria-hidden />{tr('Al calendario', 'To calendar')}
          </button>
          <button type="button" onClick={() => window.print()} className="btn-ghost inline-flex items-center gap-1.5">
            <Printer className="h-4 w-4" aria-hidden />{tr('Imprimir', 'Print')}
          </button>
        </div>
        <div className="flex items-end">
          <button type="button" onClick={borrarPlan} className="btn-danger inline-flex items-center gap-1.5" disabled={ocupado}>
            <Trash2 className="h-4 w-4" aria-hidden />{tr('Borrar plan', 'Delete plan')}
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-coral-100 p-3 text-sm text-coral-600">{error}</p>}

      <div className="hidden print:block">
        <h1 className="font-display text-2xl">{t.title}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {dias.map((day) => {
          const fecha = fechaDelDia(t.startDate, day);
          const paradas = t.items.filter((i) => i.day === day);
          return (
            <section key={day} className="card flex flex-col p-5 print:break-inside-avoid print:shadow-none" data-testid={`dia-${day}`} aria-labelledby={`titulo-dia-${day}`}>
              <h2 id={`titulo-dia-${day}`} className="font-display text-lg text-selva-900">
                {tr(`Día ${day}`, `Day ${day}`)}
                {fecha && <span className="ml-2 text-sm font-normal capitalize text-pizarra">{fmtDia(fecha)}</span>}
              </h2>
              {paradas.length ? (
                <ol className="mt-3 space-y-3">
                  {paradas.map((i, idx) => {
                    const href = enlaceParada(i);
                    return (
                      <li key={i.id} className="rounded-xl bg-crema p-3 ring-1 ring-selva-900/5" data-testid="parada">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-selva-800 ring-1 ring-selva-900/10">{tr(...TIPO_PARADA[i.kind])}</span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-selva-900">
                              {href ? <Link href={href} className="inline-flex items-center gap-1 hover:underline">{i.title}<ExternalLink className="h-3 w-3" aria-hidden /></Link> : i.title}
                            </p>
                            {(i.time || i.note) && (
                              <p className="mt-0.5 text-xs text-pizarra">
                                {i.time && <span className="mr-2 inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{i.time}</span>}
                                {i.note && <span className="inline-flex items-center gap-1"><StickyNote className="h-3 w-3" aria-hidden />{i.note}</span>}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 print:hidden">
                          <button type="button" className="btn-ghost px-2 py-1" disabled={ocupado || idx === 0} onClick={() => llamar(`/me/trips/${t.id}/items/${i.id}`, { method: 'PATCH', body: { move: 'up' } })} aria-label={tr(`Subir ${i.title}`, `Move ${i.title} up`)}><ArrowUp className="h-3.5 w-3.5" aria-hidden /></button>
                          <button type="button" className="btn-ghost px-2 py-1" disabled={ocupado || idx === paradas.length - 1} onClick={() => llamar(`/me/trips/${t.id}/items/${i.id}`, { method: 'PATCH', body: { move: 'down' } })} aria-label={tr(`Bajar ${i.title}`, `Move ${i.title} down`)}><ArrowDown className="h-3.5 w-3.5" aria-hidden /></button>
                          <label className="sr-only" htmlFor={`dia-${i.id}`}>{tr('Mover al día', 'Move to day')}</label>
                          <select id={`dia-${i.id}`} className="input w-auto py-1 text-xs" value={i.day} disabled={ocupado} onChange={(e) => llamar(`/me/trips/${t.id}/items/${i.id}`, { method: 'PATCH', body: { day: Number(e.target.value) } })}>
                            {dias.map((d) => <option key={d} value={d}>{tr(`Día ${d}`, `Day ${d}`)}</option>)}
                          </select>
                          <label className="sr-only" htmlFor={`hora-${i.id}`}>{tr('Hora', 'Time')}</label>
                          <input id={`hora-${i.id}`} type="time" className="input w-auto py-1 text-xs" defaultValue={i.time ?? ''} disabled={ocupado} onBlur={(e) => { if ((e.target.value || null) !== i.time) void llamar(`/me/trips/${t.id}/items/${i.id}`, { method: 'PATCH', body: { time: e.target.value } }); }} />
                          <button type="button" className="ml-auto text-xs font-semibold text-coral-600 hover:underline" disabled={ocupado} onClick={() => llamar(`/me/trips/${t.id}/items/${i.id}`, { method: 'DELETE' })}>{tr('Quitar', 'Remove')}</button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-pizarra">{tr('Sin paradas todavía.', 'No stops yet.')}</p>
              )}
              <form onSubmit={(e) => agregar(e, day)} className={cn('mt-4 grid grid-cols-[auto_1fr] gap-2 border-t border-selva-900/10 pt-4 print:hidden')}>
                <label className="sr-only" htmlFor={`tipo-${day}`}>{tr('Tipo', 'Type')}</label>
                <select id={`tipo-${day}`} name="kind" className="input w-auto py-1.5 text-sm" defaultValue="SITE">
                  <option value="SITE">{tr('Sitio', 'Sight')}</option>
                  <option value="NOTE">{tr('Nota', 'Note')}</option>
                </select>
                <label className="sr-only" htmlFor={`titulo-${day}`}>{tr('Qué', 'What')}</label>
                <input id={`titulo-${day}`} name="title" required minLength={2} maxLength={140} className="input py-1.5 text-sm" placeholder={tr('Ej.: Salto de los Micos', 'E.g.: Salto de los Micos')} />
                <label className="sr-only" htmlFor={`hora-nueva-${day}`}>{tr('Hora', 'Time')}</label>
                <input id={`hora-nueva-${day}`} name="time" type="time" className="input w-auto py-1.5 text-sm" />
                <span className="flex gap-2">
                  <label className="sr-only" htmlFor={`nota-${day}`}>{tr('Nota', 'Note')}</label>
                  <input id={`nota-${day}`} name="note" maxLength={300} className="input flex-1 py-1.5 text-sm" placeholder={tr('Nota (opcional)', 'Note (optional)')} />
                  <button type="submit" className="btn-primary px-3 py-1.5" disabled={ocupado} aria-label={tr(`Agregar al día ${day}`, `Add to day ${day}`)}><Plus className="h-4 w-4" aria-hidden /></button>
                </span>
              </form>
            </section>
          );
        })}
      </div>

      <p className="flex items-start gap-2 text-sm text-pizarra print:hidden">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-naranja-600" aria-hidden />
        {tr('Para agregar experiencias, negocios o eventos, abre su ficha y usa «Añadir a mi viaje».', 'To add experiences, businesses or events, open their page and use “Add to my trip”.')}
        {' '}<Link href={t.destinationSlug ? `/destinos/${t.destinationSlug}` : '/destinos'} className="font-semibold text-anil-700 hover:underline">{tr('Explorar', 'Explore')}</Link>
      </p>
    </div>
  );
}
