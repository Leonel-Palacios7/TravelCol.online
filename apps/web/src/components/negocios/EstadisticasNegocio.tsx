'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BarChart3, Eye, Globe, Lock, MapPinned, MessageCircle, Phone } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useIdioma, useTr } from '@/lib/i18n/cliente';
import { cn } from '@/lib/cn';

interface Totales { views: number; whatsapp: number; calls: number; directions: number; website: number }
interface Stats { days: number; totals: Totales; previous: Totales; daily: Array<{ day: string } & Totales> }

/** Visitas y clics de los últimos 30 días frente a los 30 anteriores (planes Destacado y Premium). */
export function EstadisticasNegocio({ businessId, enabled }: { businessId: string; enabled: boolean }) {
  const tr = useTr();
  const idioma = useIdioma();
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    api<Stats>(`/me/businesses/${businessId}/stats`).then(setData).catch(() => setError(true));
  }, [businessId, enabled]);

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
  return (
    <section className="card p-6" data-testid="estadisticas-negocio">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-naranja-600" aria-hidden />
        <h2 className="font-semibold text-selva-900">{tr('Estadísticas de los últimos 30 días', 'Stats for the last 30 days')}</h2>
      </div>
      {error && <p className="mt-3 text-sm text-coral-600">{tr('No pudimos cargar tus estadísticas. Intenta de nuevo más tarde.', 'We could not load your stats. Try again later.')}</p>}
      {!data && !error && <p className="mt-3 text-sm text-pizarra">{tr('Cargando…', 'Loading…')}</p>}
      {data && (
        <>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {kpis.map(({ k, label, icon: Icon }) => {
              const ahora = data.totals[k];
              const antes = data.previous[k];
              const cambio = antes === 0 ? null : Math.round(((ahora - antes) / antes) * 100);
              return (
                <li key={k} className="rounded-xl bg-crema p-4 ring-1 ring-selva-900/5">
                  <p className="flex items-center gap-1.5 text-xs text-pizarra"><Icon className="h-3.5 w-3.5" aria-hidden />{label}</p>
                  <p className="mt-1 text-2xl font-bold text-selva-900">{ahora.toLocaleString(idioma === 'en' ? 'en-US' : 'es-CO')}</p>
                  <p className={cn('text-xs', cambio === null ? 'text-pizarra' : cambio >= 0 ? 'text-selva-700' : 'text-coral-600')}>
                    {cambio === null ? tr('Sin datos del mes anterior', 'No data for the previous month') : `${cambio >= 0 ? '+' : ''}${cambio} % ${tr('vs. 30 días antes', 'vs. previous 30 days')}`}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="mt-5" role="img" aria-label={tr('Visitas por día', 'Views per day')}>
            <div className="flex h-28 items-end gap-[3px]">
              {data.daily.map((d) => (
                <div key={d.day} title={`${d.day}: ${d.views}`} className="flex-1 rounded-t bg-naranja-400/80 transition hover:bg-naranja-500" style={{ height: `${Math.max(3, (d.views / max) * 100)}%` }} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-pizarra"><span>{data.daily[0]?.day}</span><span>{data.daily.at(-1)?.day}</span></div>
          </div>
          <p className="mt-3 text-xs text-pizarra">{tr('Contamos visitas y clics por día sin guardar quién los hizo.', 'We count views and clicks per day without storing who made them.')}</p>
        </>
      )}
    </section>
  );
}
