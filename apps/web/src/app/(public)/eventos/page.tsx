import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, PartyPopper, Plus } from 'lucide-react';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, type EventCategory } from '@travelcol/contracts';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { TarjetaEvento } from '@/components/eventos/TarjetaEvento';
import { JsonLd } from '@/components/seo/JsonLd';
import { apiGetOrNull } from '@/lib/api-server';
import { abs } from '@/lib/seo';
import { cn } from '@/lib/cn';
import type { EventPublic, Paged } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Eventos en Villeta, Sasaima y La Vega: fiestas, conciertos y ferias',
  description: 'Próximos eventos de cada municipio: fiestas, conciertos, ferias y planes especiales. Mira el lugar y escribe a los organizadores por WhatsApp.',
  alternates: { canonical: '/eventos' },
};

type SP = Promise<{ municipio?: string; categoria?: string; page?: string }>;
const MUNICIPIOS = [{ slug: '', nombre: 'Todos' }, { slug: 'villeta', nombre: 'Villeta' }, { slug: 'sasaima', nombre: 'Sasaima' }, { slug: 'la-vega', nombre: 'La Vega' }];

export default async function EventosPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const municipio = MUNICIPIOS.some((m) => m.slug === sp.municipio) ? sp.municipio ?? '' : '';
  const categoria = (EVENT_CATEGORIES as readonly string[]).includes(sp.categoria ?? '') ? (sp.categoria as EventCategory) : '';
  const page = Math.max(1, Math.min(200, Number(sp.page) || 1));
  const q = new URLSearchParams({ page: String(page), pageSize: '12' });
  if (municipio) q.set('destination', municipio);
  if (categoria) q.set('category', categoria);
  const data = await apiGetOrNull<Paged<EventPublic>>(`/events?${q.toString()}`, { auth: false, revalidate: 60 });
  const enlace = (c: Record<string, string>) => {
    const p = new URLSearchParams();
    Object.entries({ municipio, categoria, ...c }).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `/eventos?${s}` : '/eventos';
  };
  const paginas = data ? Math.ceil(data.total / data.pageSize) : 0;

  return (
    <>
      {data && data.items.length > 0 && (
        <JsonLd
          data={data.items.map((e) => ({
            '@context': 'https://schema.org',
            '@type': 'Event',
            name: e.title,
            startDate: e.startsAt,
            ...(e.endsAt ? { endDate: e.endsAt } : {}),
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            location: { '@type': 'Place', name: e.venue, address: { '@type': 'PostalAddress', addressLocality: e.destination.name, addressRegion: 'Cundinamarca', addressCountry: 'CO' } },
            organizer: { '@type': 'Organization', name: e.organizerName },
            url: abs(`/eventos/${e.slug}`),
          }))}
        />
      )}
      <PageHeader eyebrow="Agenda de la región" title="Próximos eventos">
        Fiestas, conciertos, ferias y planes especiales por cada municipio. Toca un evento para ver el lugar o escribir a los organizadores.
      </PageHeader>

      <section className="container-tc py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Municipio" className="flex flex-wrap gap-2">
            {MUNICIPIOS.map((m) => (
              <Link key={m.slug || 'todos'} href={enlace({ municipio: m.slug, page: '' })} className={cn('chip', municipio === m.slug && 'chip-activo')}>{m.nombre}</Link>
            ))}
          </nav>
          <div className="flex flex-wrap gap-2">
            <Link href="/calendario-de-fiestas" className="btn-ghost"><CalendarDays className="h-4 w-4" aria-hidden />Calendario de fiestas</Link>
            <Link href="/cuenta/eventos/nuevo" className="btn-primary" data-testid="publicar-evento"><Plus className="h-4 w-4" aria-hidden />Publicar un evento</Link>
          </div>
        </div>
        <nav aria-label="Tipo de evento" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2">
          <Link href={enlace({ categoria: '', page: '' })} className={cn('chip', !categoria && 'chip-activo')}>Todos los planes</Link>
          {EVENT_CATEGORIES.map((c) => (
            <Link key={c} href={enlace({ categoria: c, page: '' })} className={cn('chip', categoria === c && 'chip-activo')}>{EVENT_CATEGORY_LABELS[c]}</Link>
          ))}
        </nav>

        <div className="mt-8">
          {!data ? (
            <EmptyState title="No pudimos cargar los eventos">Inténtalo de nuevo en unos minutos.</EmptyState>
          ) : data.items.length ? (
            <>
              <p className="mb-4 text-sm text-pizarra" aria-live="polite">{data.total} {data.total === 1 ? 'evento próximo' : 'eventos próximos'}</p>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="lista-eventos">
                {data.items.map((e) => <TarjetaEvento key={e.id} evento={e} />)}
              </div>
              {paginas > 1 && (
                <nav aria-label="Páginas" className="mt-8 flex justify-center gap-2">
                  {page > 1 && <Link href={enlace({ page: String(page - 1) })} className="btn-ghost">Anteriores</Link>}
                  {page < paginas && <Link href={enlace({ page: String(page + 1) })} className="btn-ghost">Siguientes</Link>}
                </nav>
              )}
            </>
          ) : (
            <EmptyState title="Aún no hay eventos publicados aquí" action={<Link href="/cuenta/eventos/nuevo" className="btn-primary">Publicar un evento</Link>}>
              ¿Organizas una fiesta, un concierto o una feria? Publícalo gratis: lo revisamos y sale en la agenda.
            </EmptyState>
          )}
        </div>

        <aside className="mt-12 flex flex-col items-start gap-4 rounded-3xl bg-gradient-to-r from-naranja-100 via-miel-100 to-anil-100 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-naranja-600 shadow-sm"><PartyPopper className="h-6 w-6" aria-hidden /></span>
            <div>
              <p className="text-lg font-bold text-selva-900">¿Organizas un evento en la región?</p>
              <p className="text-sm text-pizarra">Publícalo con tu WhatsApp para que los visitantes te escriban. Lo revisamos antes de mostrarlo.</p>
            </div>
          </div>
          <Link href="/cuenta/eventos/nuevo" className="btn-primary shrink-0">Publicar evento</Link>
        </aside>
      </section>
    </>
  );
}
