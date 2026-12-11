'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BarChart3, BedDouble, Download, Eye, Globe, Heart, Lock, MapPinned, MessageCircle, Phone, Star, Wallet } from 'lucide-react';
import { formatCOP } from '@/lib/format';
import { api } from '@/lib/api-client';
import { useIdioma, useTr } from '@/lib/i18n/cliente';
import { cn } from '@/lib/cn';

interface Totales { views: number; whatsapp: number; calls: number; directions: number; website: number }
interface Resultado { bookings: number; revenueCop: number; nights: number; favorites: number }
interface Stats {
  days: number;
  totals: Totales;
  previous: Totales;
  daily: Array<{ day: string } & Totales>;
  business?: { current: Resultado & { reviews: number }; previous: Resultado; rating: number | null; reviewCount: number };
}

const PERIODOS = [7, 30, 90] as const;

function variacion(ahora: number, antes: number) {
  return antes === 0 ? null : Math.round(((ahora - antes) / antes) * 100);
}

/** Exporta el detalle diario como CSV (se abre en Excel o Google Sheets). */
function descargarCsv(data: Stats, idioma: 'es' | 'en') {
  const cab = idioma === 'en' ? ['date', 'views', 'whatsapp', 'calls', 'directions', 'website'] : ['fecha', 'visitas', 'whatsapp', 'llamadas', 'como_llegar', 'sitio_web'];
  const filas = data.daily.map((d) => [d.day, d.views, d.whatsapp, d.calls, d.directions, d.website].join(','));
  const blob = new Blob([[cab.join(','), ...filas].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `estadisticas-${data.days}-dias.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Visitas, clics y resultados del negocio en 7, 30 o 90 días frente al periodo anterior (planes Destacado y Premium). */
export function EstadisticasNegocio({ businessId, enabled }: { businessId: string; enabled: boolean }) {
  const tr = useTr();
  const idioma = useIdioma();
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(30);

  useEffect(() => {
    if (!enabled) return;
    let vigente = true;
    api<Stats>(`/me/businesses/${businessId}/stats?dias=${dias}`)
      .then((d) => { if (vigente) { setData(d); setError(false); } })
      .catch(() => { if (vigente) setError(true); });
    return () => { vigente = false; };
  }, [businessId, enabled, dias]);

  if (!enabled) {
    return (
      <section className="card flex flex-col gap-3 p-6 sm:flex-row sm:items-center" data-testid="estadisticas-bloqueadas">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><Lock className="h-5 w-5" aria-hidden /></span>
        <div className="flex-1">
          <h2 className="font-semibold text-selva-900">{tr('Estadísticas de visitas y clics', 'Visit and click stats')}</h2>
          <p className="text-sm text-pizarra">{tr('Mira cuánta gente ve tu ficha y cuántos te escriben, te llaman o piden cómo llegar. Vienen con Destacado y Premium.', 'See how many people view your listing and how many message, call or ask for directions. Included with Featured and Premium.')}</p>
        </div>
        <Link href="/para-negocios#planes" className="btn-primary">{tr('Ver planes', 'See plans')}</Link>
      </section>
    );
  }

  const kpis: Array<{ k: keyof Totales; label: string; icon: typeof Eye }> = [
    { k: 'views', label: tr('Visitas a tu ficha', 'Listing views'), icon: Eye },
    { k: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { k: 'calls', label: tr('Llamadas', 'Calls'), icon: Phone },
    { k: 'directions', label: tr('Cómo llegar', 'Directions'), icon: MapPinned },
    { k: 'website', label: tr('Sitio web', 'Website'), icon: Globe },
  ];
  const max = Math.max(1, ...(data?.daily.map((d) => d.views) ?? [1]));
  const locale = idioma === 'en' ? 'en-US' : 'es-CO';
  const contactos = data ? data.totals.whatsapp + data.totals.calls + data.totals.directions + data.totals.website : 0;
  const conversion = data && data.totals.views > 0 ? Math.round((contactos / data.totals.views) * 1000) / 10 : null;
  const textoCambio = (c: number | null) =>
    c === null ? tr('Sin datos del periodo anterior', 'No data for the previous period') : `${c >= 0 ? '+' : ''}${c} % ${tr(`vs. ${data?.days} días antes`, `vs. previous ${data?.days} days`)}`;
  const neg = data?.business;
  const resultados = neg
    ? [
        { id: 'reservas', label: tr('Reservas confirmadas', 'Confirmed bookings'), icon: BedDouble, valor: neg.current.bookings.toLocaleString(locale), cambio: variacion(neg.current.bookings, neg.previous.bookings) },
        { id: 'ingresos', label: tr('Ingresos por reservas', 'Booking revenue'), icon: Wallet, valor: formatCOP(neg.current.revenueCop), cambio: variacion(neg.current.revenueCop, neg.previous.revenueCop) },
        { id: 'favoritos', label: tr('Nuevos favoritos', 'New favorites'), icon: Heart, valor: neg.current.favorites.toLocaleString(locale), cambio: variacion(neg.current.favorites, neg.previous.favorites) },
        { id: 'resenas', label: tr('Calificación', 'Rating'), icon: Star, valor: neg.rating === null ? '—' : neg.rating.toFixed(1), cambio: null, nota: tr(`${neg.reviewCount} reseñas · ${neg.current.reviews} nuevas`, `${neg.reviewCount} reviews · ${neg.current.reviews} new`) },
      ]
    : [];
  return (
    <section className="card p-6" data-testid="estadisticas-negocio">
      <div className="flex flex-wrap items-center gap-3">
        <BarChart3 className="h-5 w-5 text-naranja-600" aria-hidden />
        <h2 className="flex-1 font-semibold text-selva-900">{tr(`Estadísticas de los últimos ${dias} días`, `Stats for the last ${dias} days`)}</h2>
        <div role="group" aria-label={tr('Periodo', 'Period')} className="inline-flex rounded-full bg-crema p-1 ring-1 ring-selva-900/10">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setDias(p)}
              aria-pressed={dias === p}
              className={cn('rounded-full px-3 py-1 text-xs font-semibold transition', dias === p ? 'bg-selva-800 text-white' : 'text-selva-800 hover:bg-white')}
            >
              {tr(`${p} días`, `${p} days`)}
            </button>
          ))}
        </div>
        {data && (
          <button type="button" onClick={() => descargarCsv(data, idioma)} className="btn-ghost inline-flex items-center gap-1.5 text-xs" data-testid="exportar-estadisticas">
            <Download className="h-3.5 w-3.5" aria-hidden />{tr('Exportar CSV', 'Export CSV')}
          </button>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-coral-600">{tr('No pudimos cargar tus estadísticas. Intenta de nuevo más tarde.', 'We could not load your stats. Try again later.')}</p>}
      {!data && !error && <p className="mt-3 text-sm text-pizarra">{tr('Cargando…', 'Loading…')}</p>}
      {data && (
        <>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {kpis.map(({ k, label, icon: Icon }) => {
              const ahora = data.totals[k];
              const antes = data.previous[k];
              const cambio = variacion(ahora, antes);
              return (
                <li key={k} className="rounded-xl bg-crema p-4 ring-1 ring-selva-900/5">
                  <p className="flex items-center gap-1.5 text-xs text-pizarra"><Icon className="h-3.5 w-3.5" aria-hidden />{label}</p>
                  <p className="mt-1 text-2xl font-bold text-selva-900">{ahora.toLocaleString(locale)}</p>
                  <p className={cn('text-xs', cambio === null ? 'text-pizarra' : cambio >= 0 ? 'text-selva-700' : 'text-coral-600')}>{textoCambio(cambio)}</p>
                </li>
              );
            })}
          </ul>
          {resultados.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-selva-900">{tr('Resultados del negocio', 'Business results')}</h3>
              <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="resultados-negocio">
                {resultados.map(({ id, label, icon: Icon, valor, cambio, nota }) => (
                  <li key={id} className="rounded-xl bg-white p-4 ring-1 ring-selva-900/10">
                    <p className="flex items-center gap-1.5 text-xs text-pizarra"><Icon className="h-3.5 w-3.5" aria-hidden />{label}</p>
                    <p className="mt-1 text-xl font-bold text-selva-900">{valor}</p>
                    <p className={cn('text-xs', nota || cambio === null ? 'text-pizarra' : cambio >= 0 ? 'text-selva-700' : 'text-coral-600')}>{nota ?? textoCambio(cambio)}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
          {conversion !== null && (
            <p className="mt-4 text-sm text-selva-900" data-testid="tasa-contacto">
              {tr(
                `De cada 100 visitas, ${conversion.toLocaleString(locale)} terminan en un contacto (WhatsApp, llamada, cómo llegar o sitio web).`,
                `Out of every 100 views, ${conversion.toLocaleString(locale)} turn into a contact (WhatsApp, call, directions or website).`,
              )}
            </p>
          )}
          <div className="mt-5" role="img" aria-label={tr('Visitas por día', 'Views per day')}>
            <div className="flex h-28 items-end gap-[3px]">
              {data.daily.map((d) => (
                <div key={d.day} title={`${d.day}: ${d.views}`} className="flex-1 rounded-t bg-naranja-400/80 transition hover:bg-naranja-500" style={{ height: `${Math.max(3, (d.views / max) * 100)}%` }} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-pizarra"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></div>
          </div>
          <p className="mt-3 text-xs text-pizarra">{tr('Contamos visitas y clics por día sin guardar quién los hizo. Los ingresos son el total pagado por las reservas de hospedaje confirmadas en el periodo.', 'We count views and clicks per day without storing who made them. Revenue is the total paid for lodging bookings confirmed in the period.')}</p>
        </>
      )}
    </section>
  );
}
