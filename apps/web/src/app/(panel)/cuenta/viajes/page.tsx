import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, MapPin, Route } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { NuevoViaje } from '@/components/viajes/NuevoViaje';
import type { DestinationRow } from '@/lib/types';
import type { TripRow } from '@/lib/viajes';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Planificador de viaje', robots: { index: false } };

export default async function ViajesPage() {
  const tr = await getTr();
  await requireSession('/cuenta/viajes');
  const [planes, municipios] = await Promise.all([apiGet<TripRow[]>('/me/trips'), apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 })]);
  const nombre = new Map(municipios.map((m) => [m.slug, m.name]));
  return (
    <>
      <PanelTitle title={tr('Planificador de viaje', 'Trip planner')}>
        {tr('Arma tu itinerario por días con experiencias, negocios, eventos y sitios. Se guarda en tu cuenta y lo puedes pasar a tu calendario.', 'Build your day-by-day itinerary with experiences, businesses, events and sights. It is saved in your account and you can add it to your calendar.')}
      </PanelTitle>
      <NuevoViaje municipios={municipios.map((m) => ({ slug: m.slug, name: m.name }))} />
      <div className="mt-8">
        {planes.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="mis-viajes">
            {planes.map((p) => (
              <li key={p.id}>
                <Link href={`/cuenta/viajes/${p.id}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-suave">
                  <p className="flex items-center gap-2 font-semibold text-selva-900"><Route className="h-4 w-4 text-naranja-600" aria-hidden />{p.title}</p>
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-pizarra">
                    {p.destinationSlug && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{nombre.get(p.destinationSlug) ?? p.destinationSlug}</span>}
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden />{p.startDate ? `${formatDate(`${p.startDate}T12:00:00Z`, tr.idioma)} · ` : ''}{tr(`${p.days} días`, `${p.days} days`)}</span>
                    <span>{tr(`${p.itemCount} paradas`, `${p.itemCount} stops`)}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={tr('Aún no tienes planes de viaje', 'You have no trip plans yet')}>
            {tr('Crea uno arriba y luego agrega lo que quieras hacer en cada día.', 'Create one above and then add what you want to do each day.')}
          </EmptyState>
        )}
      </div>
    </>
  );
}
