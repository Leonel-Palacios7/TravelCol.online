import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CalendarHeart, Megaphone, PartyPopper } from 'lucide-react';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, type EventCategory, type EventPublicDto } from '@travelcol/contracts';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { JsonLd } from '@/components/seo/JsonLd';
import { ListaEventos } from '@/components/eventos/ListaEventos';
import { apiGetOrNull } from '@/lib/api-server';
import { cn } from '@/lib/cn';
import { hoyBogota, proximasFiestas } from '@/lib/fiestas';
import { getIdioma, getT } from '@/lib/i18n/server';
import { LOCALE } from '@/lib/i18n/core';
import { abs, migasJsonLd } from '@/lib/seo';
import type { DestinationRow } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Próximos eventos en Villeta, Sasaima y La Vega',
  description: 'Fiestas, conciertos, ferias y planes especiales en cada municipio. Mira el lugar en el mapa y escribe a los organizadores por WhatsApp.',
  alternates: { canonical: '/eventos' },
};

type SP = { municipio?: string; tipo?: string; evento?: string };

export default async function EventosPage({ searchParams }: { searchParams: Promise<SP> }) {
  const t = await getT();
  const idioma = await getIdioma();
  const sp = await searchParams;
  const tipo = (EVENT_CATEGORIES as readonly string[]).includes(sp.tipo ?? '') ? (sp.tipo as EventCategory) : null;
  const destinos = (await apiGetOrNull<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 })) ?? [];
  const municipio = destinos.some((d) => d.slug === sp.municipio) ? sp.municipio! : null;
  const q = new URLSearchParams({ limit: '100' });
  if (municipio) q.set('destination', municipio);
  if (tipo) q.set('category', tipo);
  const eventos = await apiGetOrNull<EventPublicDto[]>(`/events?${q}`, { auth: false, revalidate: 60 });
  const enlace = (cambio: Partial<Record<'municipio' | 'tipo', string | null>>) => {
    const p = new URLSearchParams();
    const m = 'municipio' in cambio ? cambio.municipio : municipio;
    const k = 'tipo' in cambio ? cambio.tipo : tipo;
    if (m) p.set('municipio', m);
    if (k) p.set('tipo', k);
    return `/eventos${p.size ? `?${p}` : ''}`;
  };
  const fiestas = proximasFiestas(hoyBogota(), 45).filter((f) => f.confirmada).slice(0, 4);
  const fmt = (iso: string) => new Intl.DateTimeFormat(LOCALE[idioma], { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${iso}T00:00:00Z`));

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Eventos', ruta: '/eventos' }]),
          ...(eventos ?? []).filter((e) => !e.isDemo).map((e) => ({
            '@context': 'https://schema.org', '@type': 'Event', name: e.title, startDate: e.startsAt, ...(e.endsAt ? { endDate: e.endsAt } : {}),
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled', description: e.description,
            url: abs(`/eventos?evento=${e.slug}`), location: { '@type': 'Place', name: e.venue, address: `${e.address ?? ''} ${e.destination.name}, Cundinamarca, Colombia`.trim() },
            organizer: { '@type': 'Organization', name: e.organizerName },
          })),
        ]}
      />
      <PageHeader eyebrow={t('Próximos eventos')} title={t('Fiestas, conciertos, ferias y planes especiales')}>
        {t('Toca un evento para ver el lugar o escribir a los organizadores.')}
      </PageHeader>

      <section className="container-tc py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label={t('Filtrar por municipio')} className="flex flex-wrap gap-2">
            <Link href={enlace({ municipio: null })} className={cn('chip', !municipio && 'chip-activo')} aria-current={!municipio ? 'page' : undefined}>{t('Todos los municipios')}</Link>
            {destinos.map((d) => (
              <Link key={d.slug} href={enlace({ municipio: d.slug })} className={cn('chip', municipio === d.slug && 'chip-activo')} aria-current={municipio === d.slug ? 'page' : undefined}>{d.name}</Link>
            ))}
          </nav>
          <Link href="/eventos/publicar" className="btn-primary"><Megaphone className="h-4 w-4" aria-hidden />{t('Publica tu evento')}</Link>
        </div>
        <nav aria-label={t('Filtrar por tipo')} className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <Link href={enlace({ tipo: null })} className={cn('chip', !tipo && 'chip-activo')}>{t('Todo')}</Link>
          {EVENT_CATEGORIES.map((c) => (
            <Link key={c} href={enlace({ tipo: c })} className={cn('chip', tipo === c && 'chip-activo')}>{t(EVENT_CATEGORY_LABELS[c])}</Link>
          ))}
        </nav>

        <div className="mt-8">
          {eventos === null ? (
            <EmptyState title={t('No pudimos cargar los eventos')}>{t('Inténtalo de nuevo en unos minutos.')}</EmptyState>
          ) : eventos.length === 0 ? (
            <EmptyState title={t('No hay eventos próximos con estos filtros')}>
              {t('¿Organizas algo en la región? Publícalo gratis: lo revisamos y lo mostramos aquí.')}
            </EmptyState>
          ) : (
            <Suspense>
              <ListaEventos eventos={eventos} />
            </Suspense>
          )}
        </div>

        {fiestas.length > 0 && (
          <aside className="mt-14 rounded-[2rem] bg-arena p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-bold text-selva-900"><CalendarHeart className="h-5 w-5 text-naranja-600" aria-hidden />{t('Fechas especiales que vienen')}</h2>
              <Link href="/fiestas" className="text-sm font-semibold text-naranja-700 hover:underline">{t('Ver el calendario de fiestas')}</Link>
            </div>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {fiestas.map((f) => (
                <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-naranja-100">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white ${f.tipo === 'municipal' ? 'bg-naranja-600' : f.tipo === 'festivo' ? 'bg-selva-900' : 'bg-anil-600'}`}><PartyPopper className="h-5 w-5" aria-hidden /></span>
                  <span><span className="block text-xs font-semibold text-naranja-700 uppercase">{fmt(f.fecha)}</span><span className="text-sm font-semibold text-selva-900">{f.nombre[idioma]}</span></span>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <div className="mt-10 grid gap-6 rounded-[2rem] bg-selva-900 p-8 text-white sm:grid-cols-[1.4fr_1fr] sm:items-center">
          <div>
            <h2 className="text-2xl font-bold">{t('¿Organizas un evento?')}</h2>
            <p className="mt-2 text-white/80">{t('Publicarlo es gratis. Lo revisamos en un día hábil y aparece en el calendario de su municipio, con mapa y botón de WhatsApp. Si quieres más visibilidad, pídenos la opción de evento destacado.')}</p>
          </div>
          <Link href="/eventos/publicar" className="btn-primary justify-self-start sm:justify-self-end">{t('Publica tu evento')}</Link>
        </div>
      </section>
    </>
  );
}
