import type { Metadata } from 'next';
import { getIdioma } from '@/lib/i18n/server';
import { getTr } from '@/lib/i18n/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarPlus, Clock, ExternalLink, Mail, MapPin, MessageCircle, Navigation, Star, Ticket, User } from 'lucide-react';
import { EVENT_CATEGORY_LABELS, EVENT_CATEGORY_LABELS_EN, whatsappLink } from '@travelcol/contracts';
import { AgregarAViaje } from '@/components/viajes/AgregarAViaje';
import { JsonLd } from '@/components/seo/JsonLd';
import { apiGetOrNull } from '@/lib/api-server';
import { abs, migasJsonLd, SITE } from '@/lib/seo';
import { formatCOP, formatPhone } from '@/lib/format';
import type { EventPublic } from '@/lib/types';
import { cuandoEvento, diaEvento, enlaceCalendario, enlaceLugar, mesEvento } from '@/components/eventos/util';

type Params = { params: Promise<{ slug: string }> };
const load = (slug: string) => (/^[a-z0-9-]{3,120}$/.test(slug) ? apiGetOrNull<EventPublic>(`/events/${slug}`, { auth: false, revalidate: 60 }) : null);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const e = await load((await params).slug);
  if (!e) return { title: 'Evento no encontrado', robots: { index: false } };
  return {
    title: `${e.title} · ${e.destination.name}`,
    description: `${cuandoEvento(e)} en ${e.venue}, ${e.destination.name}. ${e.description.slice(0, 120)}`,
    alternates: { canonical: `/eventos/${e.slug}` },
    openGraph: { url: `/eventos/${e.slug}`, title: e.title, description: e.description.slice(0, 200) },
  };
}

export default async function EventoPage({ params }: Params) {
  const e = await load((await params).slug);
  if (!e) notFound();
  const tr = await getTr();
  const idioma = await getIdioma();
  const wa = whatsappLink(e.organizerWhatsapp, `Hola, vi en TravelCol el evento "${e.title}" y quiero más información.`);
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Event',
            name: e.title,
            description: e.description,
            startDate: e.startsAt,
            ...(e.endsAt ? { endDate: e.endsAt } : {}),
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            location: {
              '@type': 'Place', name: e.venue,
              address: { '@type': 'PostalAddress', streetAddress: e.address ?? undefined, addressLocality: e.destination.name, addressRegion: 'Cundinamarca', addressCountry: 'CO' },
              ...(e.lat !== null && e.lng !== null ? { geo: { '@type': 'GeoCoordinates', latitude: e.lat, longitude: e.lng } } : {}),
            },
            organizer: { '@type': 'Organization', name: e.organizerName },
            ...(e.tickets ? { offers: { '@type': 'Offer', url: abs(`/experiencias/${e.tickets.slug}`), price: e.tickets.priceCop, priceCurrency: 'COP', availability: 'https://schema.org/InStock' } } : {}),
            url: abs(`/eventos/${e.slug}`),
          },
          migasJsonLd([{ nombre: 'Eventos', ruta: '/eventos' }, { nombre: e.title, ruta: `/eventos/${e.slug}` }]),
        ]}
      />
      <section className="container-tc py-10">
        <nav aria-label={tr("Migas", "Breadcrumb")} className="text-sm text-pizarra">
          <Link href="/eventos" className="hover:underline">{tr('Eventos', 'Events')}</Link> / <Link href={`/eventos?municipio=${e.destination.slug}`} className="hover:underline">{e.destination.name}</Link>
        </nav>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <article>
            <div className="flex items-start gap-5">
              <span className="flex w-20 shrink-0 flex-col items-center rounded-3xl bg-naranja-500 py-3 text-tinta shadow-suave" aria-hidden>
                <span className="text-3xl leading-none font-bold">{diaEvento(e.startsAt)}</span>
                <span className="text-sm font-semibold uppercase">{mesEvento(e.startsAt, idioma)}</span>
              </span>
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-full bg-anil-100 px-2.5 py-0.5 font-semibold text-anil-700">{tr(EVENT_CATEGORY_LABELS[e.category], EVENT_CATEGORY_LABELS_EN[e.category])}</span>
                  {e.featured && <span className="inline-flex items-center gap-1 rounded-full bg-naranja-500 px-2.5 py-0.5 font-bold text-tinta" data-testid="evento-destacado"><Star className="h-3.5 w-3.5" aria-hidden />{tr('Destacado', 'Featured')}</span>}
                  {e.isDemo && <span className="rounded-full bg-anil-600 px-2.5 py-0.5 font-bold text-white">DEMO</span>}
                </p>
                <h1 className="mt-2 text-3xl font-bold text-selva-900 sm:text-4xl">{e.title}</h1>
              </div>
            </div>
            <ul className="mt-6 space-y-3 text-tinta">
              <li className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><span className="first-letter:uppercase">{cuandoEvento(e, idioma)}</span></li>
              <li className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><span>{e.venue}{e.address ? `, ${e.address}` : ''} · {e.destination.name}, Cundinamarca</span></li>
              {e.priceText && <li className="flex gap-3"><Ticket className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><span>{e.priceText}</span></li>}
              <li className="flex gap-3"><User className="mt-0.5 h-5 w-5 shrink-0 text-naranja-600" aria-hidden /><span>{tr('Organiza: ', 'Organizer: ')}{e.organizerName}</span></li>
            </ul>
            <h2 className="mt-8 text-xl font-semibold text-selva-900">{tr("Sobre el evento", "About the event")}</h2>
            <p className="mt-2 whitespace-pre-line text-pizarra">{e.description}</p>
            <p className="mt-8 text-xs text-pizarra">{tr('TravelCol revisa los eventos antes de publicarlos, pero el organizador es el responsable de la información, la boletería y el desarrollo del evento. Si algo no coincide, ', 'TravelCol reviews events before publishing them, but the organizer is responsible for the information, tickets and running of the event. If something doesn’t match, ')}<Link href="/contacto?tipo=QUEJA" className="underline">{tr('avísanos', 'let us know')}</Link>.</p>
          </article>
          <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <div className="card space-y-3 p-6">
              {e.tickets && (
                <>
                  <Link href={`/experiencias/${e.tickets.slug}`} className="btn-miel w-full" data-testid="comprar-entradas"><Ticket className="h-4 w-4" aria-hidden />{tr('Comprar entradas', 'Buy tickets')}</Link>
                  <p className="text-center text-xs text-pizarra">{tr('Desde', 'From')} {formatCOP(e.tickets.priceCop)} · {tr('pago seguro en TravelCol', 'secure payment on TravelCol')}</p>
                </>
              )}
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary w-full" data-testid="whatsapp-organizador"><MessageCircle className="h-4 w-4" aria-hidden />{tr('Escribir al organizador', 'Message the organizer')}</a>
              <p className="text-center text-xs text-pizarra">WhatsApp {formatPhone(e.organizerWhatsapp)}</p>
              <a href={enlaceLugar(e)} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full" data-testid="ver-lugar"><Navigation className="h-4 w-4" aria-hidden />{tr('Ver el lugar y cómo llegar', 'See the venue and directions')}</a>
              <a href={enlaceCalendario(e, SITE)} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full"><CalendarPlus className="h-4 w-4" aria-hidden />{tr('Agregar a mi calendario', 'Add to my calendar')}</a>
              <AgregarAViaje kind="EVENT" slug={e.slug} municipio={e.destination.slug} nombreMunicipio={e.destination.name} className="w-full justify-center" />
              {e.organizerEmail && <a href={`mailto:${e.organizerEmail}`} className="btn-ghost w-full"><Mail className="h-4 w-4" aria-hidden />{e.organizerEmail}</a>}
              {e.externalUrl && <a href={e.externalUrl} target="_blank" rel="noopener nofollow" className="btn-ghost w-full"><ExternalLink className="h-4 w-4" aria-hidden />{tr('Más información', 'More information')}</a>}
            </div>
            <Link href={`/destinos/${e.destination.slug}`} className="block rounded-2xl bg-selva-50 p-4 text-sm text-selva-900 hover:underline">{tr(`Qué más hacer en ${e.destination.name} →`, `More things to do in ${e.destination.name} →`)}</Link>
            <Link href={`/negocios?destination=${e.destination.slug}&category=hoteles-y-hospedajes`} className="block rounded-2xl bg-miel-100 p-4 text-sm text-tinta hover:underline">{tr(`Dónde dormir en ${e.destination.name} →`, `Where to stay in ${e.destination.name} →`)}</Link>
          </aside>
        </div>
      </section>
    </>
  );
}
