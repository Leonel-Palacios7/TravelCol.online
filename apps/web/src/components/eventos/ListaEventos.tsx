'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CalendarPlus, Clock, ExternalLink, MapPin, MessageCircle, Navigation, Share2, Sparkles, Ticket, X } from 'lucide-react';
import { EVENT_CATEGORY_LABELS, type EventPublicDto } from '@travelcol/contracts';
import { Foto } from '@/components/ui/Foto';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { useIdioma, useT } from '@/components/preferencias/Preferencias';
import { LOCALE } from '@/lib/i18n/core';
import { FOTOS, type Foto as FotoT } from '@/lib/fotos';

const MapaEvento = dynamic(() => import('./MapaEvento').then((m) => m.MapaEvento), { ssr: false, loading: () => <div className="h-48 animate-pulse rounded-2xl bg-selva-50" /> });

const FOTO: Record<EventPublicDto['category'], FotoT> = {
  FIESTA: FOTOS.pueblo, CONCIERTO: FOTOS.calleColonial, FERIA: FOTOS.supermercado, CULTURA: FOTOS.calleColonial, DEPORTE: FOTOS.parapente,
  GASTRONOMIA: FOTOS.canaAzucar, RELIGIOSO: FOTOS.pueblo, OTRO: FOTOS.atardecerMontanas,
};

const TZ = 'America/Bogota';
const wa = (tel: string) => `57${tel.replace(/\D/g, '').replace(/^57/, '')}`;
const icsFecha = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Descarga el evento como .ics para agregarlo al calendario del celular o del correo. */
function descargarIcs(e: EventPublicDto, url: string) {
  const fin = e.endsAt ?? new Date(new Date(e.startsAt).getTime() + 3 * 3600_000).toISOString();
  const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TravelCol.online//Eventos//ES', 'BEGIN:VEVENT',
    `UID:${e.id}@travelcol.online`, `DTSTAMP:${icsFecha(new Date().toISOString())}`, `DTSTART:${icsFecha(e.startsAt)}`, `DTEND:${icsFecha(fin)}`,
    `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(`${e.venue}${e.address ? `, ${e.address}` : ''}, ${e.destination.name}, Cundinamarca`)}`,
    `DESCRIPTION:${esc(`${e.description}\n\n${url}`)}`, `URL:${url}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = `${e.slug}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * Lista de eventos con su ventana de detalle: lugar en el mapa, cómo llegar, WhatsApp del
 * organizador, agregar al calendario y compartir. ?evento=<slug> abre el detalle directamente.
 */
export function ListaEventos({ eventos }: { eventos: EventPublicDto[] }) {
  const t = useT();
  const idioma = useIdioma();
  const router = useRouter();
  const ruta = usePathname();
  const sp = useSearchParams();
  const dialogo = useRef<HTMLDialogElement>(null);
  const slug = sp.get('evento');
  const abierto = eventos.find((e) => e.slug === slug) ?? null;
  const [copiado, setCopiado] = useState(false);

  const fecha = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[idioma], { timeZone: TZ, ...o }).format(new Date(iso));
  const hora = (iso: string) => fecha(iso, { hour: 'numeric', minute: '2-digit' });

  const irA = useCallback((s: string | null) => {
    const q = new URLSearchParams(sp.toString());
    if (s) q.set('evento', s); else q.delete('evento');
    router.replace(`${ruta}${q.size ? `?${q}` : ''}`, { scroll: false });
  }, [router, ruta, sp]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  // Agrupa por día (hora de Colombia).
  const dias = new Map<string, EventPublicDto[]>();
  for (const e of eventos) {
    const k = fecha(e.startsAt, { year: 'numeric', month: '2-digit', day: '2-digit' });
    dias.set(k, [...(dias.get(k) ?? []), e]);
  }
  const enlace = abierto ? `${typeof window === 'undefined' ? '' : window.location.origin}/eventos?evento=${abierto.slug}` : '';

  return (
    <>
      <div className="space-y-10">
        {[...dias.values()].map((lista) => (
          <section key={lista[0]!.startsAt} aria-label={fecha(lista[0]!.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })}>
            <h2 className="text-lg font-bold text-selva-900 first-letter:uppercase">{fecha(lista[0]!.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => irA(e.slug)}
                    className="group flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] bg-white text-left shadow-tarjeta ring-1 ring-naranja-100 transition hover:-translate-y-1 hover:shadow-suave focus-visible:outline-2 focus-visible:outline-naranja-500"
                  >
                    <div className="relative h-40 overflow-hidden">
                      <Foto foto={FOTO[e.category]} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-700 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-selva-950/70 to-transparent" />
                      <span className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-selva-900">{t(EVENT_CATEGORY_LABELS[e.category])}</span>
                        {e.isFeatured && <span className="inline-flex items-center gap-1 rounded-full bg-miel-400 px-2.5 py-1 text-xs font-semibold text-tinta"><Sparkles className="h-3 w-3" aria-hidden />{t('Destacado')}</span>}
                      </span>
                      <span className="absolute bottom-3 left-3 grid h-14 w-14 place-items-center rounded-2xl bg-white text-center shadow">
                        <span><span className="block text-xl leading-none font-bold text-naranja-600">{fecha(e.startsAt, { day: 'numeric' })}</span><span className="text-[0.65rem] font-semibold text-selva-900 uppercase">{fecha(e.startsAt, { month: 'short' })}</span></span>
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="font-semibold leading-snug text-selva-900">{t(e.title)}</p>
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-pizarra"><Clock className="h-4 w-4 shrink-0" aria-hidden />{hora(e.startsAt)}{e.endsAt ? ` – ${hora(e.endsAt)}` : ''}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-pizarra"><MapPin className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">{t(e.venue)} · {e.destination.name}</span></p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                        <span className="text-sm font-semibold text-selva-800">{e.priceInfo ? t(e.priceInfo) : ''}</span>
                        {e.isDemo && <DemoBadge />}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <dialog
        ref={dialogo}
        onClose={() => abierto && irA(null)}
        onClick={(ev) => { if (ev.target === dialogo.current) dialogo.current?.close(); }}
        aria-labelledby="evento-titulo"
        className="m-auto w-[min(40rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.75rem] bg-white p-0 text-tinta shadow-2xl backdrop:bg-selva-950/60 backdrop:backdrop-blur-sm"
      >
        {abierto && (
          <div className="max-h-[88dvh] overflow-y-auto">
            <div className="relative h-44">
              <Foto foto={FOTO[abierto.category]} sizes="640px" />
              <span className="absolute inset-0 bg-gradient-to-t from-selva-950/85 to-selva-950/10" />
              <button type="button" onClick={() => dialogo.current?.close()} className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-selva-900 hover:bg-white" aria-label={t('Cerrar')}>
                <X className="h-5 w-5" aria-hidden />
              </button>
              <div className="absolute inset-x-5 bottom-4 text-white">
                <p className="text-xs font-semibold tracking-wide text-miel-300 uppercase">{t(EVENT_CATEGORY_LABELS[abierto.category])} · {abierto.destination.name}</p>
                <h2 id="evento-titulo" className="mt-1 text-2xl leading-tight font-bold">{t(abierto.title)}</h2>
              </div>
            </div>
            <div className="space-y-5 p-5 sm:p-6">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><div><dt className="text-xs text-pizarra">{t('Cuándo')}</dt><dd className="font-semibold text-selva-900 first-letter:uppercase">{fecha(abierto.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })}</dd><dd className="text-sm text-pizarra">{hora(abierto.startsAt)}{abierto.endsAt ? ` – ${hora(abierto.endsAt)}` : ''} ({t('hora de Colombia')})</dd></div></div>
                <div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><div><dt className="text-xs text-pizarra">{t('Dónde')}</dt><dd className="font-semibold text-selva-900">{t(abierto.venue)}</dd>{abierto.address && <dd className="text-sm text-pizarra">{t(abierto.address)}</dd>}</div></div>
                {abierto.priceInfo && <div className="flex gap-3"><Ticket className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><div><dt className="text-xs text-pizarra">{t('Entrada')}</dt><dd className="font-semibold text-selva-900">{t(abierto.priceInfo)}</dd></div></div>}
                <div className="flex gap-3"><Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><div><dt className="text-xs text-pizarra">{t('Organiza')}</dt><dd className="font-semibold text-selva-900">{t(abierto.organizerName)}</dd></div></div>
              </dl>
              <p className="text-sm leading-relaxed whitespace-pre-line text-tinta">{t(abierto.description)}</p>
              {abierto.isDemo && <p className="rounded-xl bg-miel-100 p-3 text-xs text-tinta">{t('Evento de demostración: el organizador y los datos no son reales.')}</p>}
              {abierto.latitude !== null && abierto.longitude !== null && <MapaEvento lat={abierto.latitude} lng={abierto.longitude} titulo={t(abierto.venue)} />}
              <div className="grid gap-2 sm:grid-cols-2">
                {abierto.organizerPhone && (
                  <a className="btn-primary bg-[#1f9d55] hover:bg-[#188046]" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${wa(abierto.organizerPhone)}?text=${encodeURIComponent(t('Hola, vi «{evento}» en TravelCol.online y quiero más información.', { evento: abierto.title }))}`}>
                    <MessageCircle className="h-4 w-4" aria-hidden />{t('Escribir al organizador')}
                  </a>
                )}
                <a
                  className="btn-ghost"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={abierto.latitude !== null && abierto.longitude !== null
                    ? `https://www.google.com/maps/dir/?api=1&destination=${abierto.latitude},${abierto.longitude}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${abierto.venue}, ${abierto.destination.name}, Cundinamarca`)}`}
                >
                  <Navigation className="h-4 w-4" aria-hidden />{t('Cómo llegar')}
                </a>
                <button type="button" className="btn-ghost" onClick={() => descargarIcs(abierto, enlace)}><CalendarPlus className="h-4 w-4" aria-hidden />{t('Agregar a mi calendario')}</button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={async () => {
                    try {
                      if (navigator.share) await navigator.share({ title: abierto.title, url: enlace });
                      else { await navigator.clipboard.writeText(enlace); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }
                    } catch { /* la persona canceló o el navegador no lo permite */ }
                  }}
                >
                  <Share2 className="h-4 w-4" aria-hidden />{copiado ? t('Enlace copiado') : t('Compartir')}
                </button>
                {abierto.website && (
                  <a className="btn-ghost sm:col-span-2" href={abierto.website} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" aria-hidden />{t('Sitio del evento')}</a>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
