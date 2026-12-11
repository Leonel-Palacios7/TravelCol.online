import type { Metadata } from 'next';
import { CANCELLATION_LABELS_EN } from '@travelcol/contracts';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowRight, Check, Clock, MapPin, ShieldCheck, Star, Users, X } from 'lucide-react';
import { labelsFor, describeCancellationPolicy, type Paginated, type ServiceCardDto, type ServiceDetailDto } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import { getSession } from '@/lib/session';
import { formatCOP, formatDuration } from '@/lib/format';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { BookingWidget } from '@/components/booking/BookingWidget';
import { FavoriteButton } from '@/components/booking/FavoriteButton';
import { AgregarAViaje } from '@/components/viajes/AgregarAViaje';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { FOTO_CATEGORIA } from '@/lib/fotos';
import { destinoEditorial, municipiosCercanos } from '@/lib/destinos';
import { abs, migasJsonLd } from '@/lib/seo';

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  if (!/^[a-z0-9-]{3,140}$/.test(slug)) return null;
  return apiGetOrNull<ServiceDetailDto>(`/services/${slug}`, { auth: false, revalidate: 30 });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = await load((await params).slug);
  if (!s) return { title: 'Experiencia no encontrada' };
  return {
    title: `${s.title} en ${s.destination.name}`,
    description: s.summary,
    alternates: { canonical: `/experiencias/${s.slug}` },
    openGraph: { type: 'website', title: s.title, description: s.summary, url: `/experiencias/${s.slug}`, images: s.cover && !s.cover.url.endsWith('.svg') ? [{ url: s.cover.url, alt: s.cover.alt }] : undefined },
    robots: s.isDemo ? { index: false } : undefined,
  };
}

export default async function ServiceDetail({ params }: Params) {
  const { slug } = await params;
  const s = await load(slug);
  if (!s) notFound();
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const idioma = await getIdioma();
  // Otras experiencias: primero las del mismo municipio y luego las de los municipios vecinos.
  const municipios = [s.destination.slug, ...municipiosCercanos(s.destination.slug)];
  const [user, ...listas] = await Promise.all([
    getSession(),
    ...municipios.map((m) => apiGetOrNull<Paginated<ServiceCardDto>>(`/services?destination=${m}&pageSize=7`, { auth: false, revalidate: 60 })),
  ]);
  const otras = listas.flatMap((l) => l?.items ?? []).filter((x) => x.id !== s.id).slice(0, 6);
  const favorites = user ? await apiGetOrNull<ServiceCardDto[]>('/users/me/favorites') : null;
  const isFav = !!favorites?.some((f) => f.id === s.id);

  const propias = s.media.filter((m) => !m.url.endsWith('.svg'));
  const extra = [FOTO_CATEGORIA[s.category.slug], ...destinoEditorial(s.destination.slug).fotos].filter((f) => !!f);
  const galeria = [
    ...propias.map((m) => ({ key: m.id, props: { src: m.url, alt: m.alt } })),
    ...extra.map((f, i) => ({ key: `extra-${i}`, props: { foto: f } })),
  ].slice(0, 3);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: s.title,
    description: s.summary,
    url: abs(`/experiencias/${s.slug}`),
    image: s.media.filter((m) => !m.url.endsWith('.svg')).map((m) => abs(m.url)),
    touristType: s.category.name,
    itinerary: { '@type': 'Place', name: `${s.destination.name}, ${s.destination.department}`, address: { '@type': 'PostalAddress', addressLocality: s.destination.name, addressRegion: s.destination.department, addressCountry: 'CO' } },
    provider: { '@type': 'Organization', name: s.provider.businessName },
    offers: {
      '@type': 'Offer', price: s.priceCop, priceCurrency: 'COP', availability: 'https://schema.org/InStock', url: abs(`/experiencias/${s.slug}`),
      ...(s.promo ? { priceValidUntil: s.promo.endsAt.slice(0, 10) } : {}),
    },
    ...(s.reviewCount > 0 && s.ratingAverage ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: s.ratingAverage, reviewCount: s.reviewCount } } : {}),
  };

  return (
    <div className="container-tc py-8">
      <JsonLd
        data={[
          jsonLd,
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Experiencias', ruta: '/experiencias' },
            { nombre: s.destination.name, ruta: `/destinos/${s.destination.slug}` },
            { nombre: s.title, ruta: `/experiencias/${s.slug}` },
          ]),
        ]}
      />
      <nav aria-label={tr("Ruta de navegación", "Breadcrumb")} className="mb-4 text-sm text-pizarra">
        <Link href="/experiencias" className="hover:underline">{tr('Experiencias', 'Experiences')}</Link> /{' '}
        <Link href={`/destinos/${s.destination.slug}`} className="hover:underline">{s.destination.name}</Link> /{' '}
        <span className="text-selva-900">{s.title}</span>
      </nav>

      {s.isDemo && (
        <div role="note" className="mb-6 flex gap-3 rounded-2xl border border-anil-600/20 bg-anil-100 p-4 text-sm text-anil-600">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          <p><strong>{tr('Experiencia de demostración.', 'Demo experience.')}</strong> {tr('Publicada para probar la plataforma: el proveedor no es real y el precio es ilustrativo. No uses datos de pago reales.', 'Published to test the platform: the provider is not real and the price is illustrative. Do not use real payment details.')}</p>
        </div>
      )}

      {/* Galería: fotos del anfitrión; si tiene menos de 3, se completa con fotos del destino.
          En celular es un carrusel deslizable (scroll-snap, sin JS); desde sm es un mosaico. */}
      <div
        className="-mx-4 flex h-[260px] snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:h-[420px] sm:grid-cols-4 sm:grid-rows-2 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        data-testid="galeria-experiencia"
        aria-label={tr('Fotos de la experiencia', 'Experience photos')}
        role="region"
        tabIndex={0}
      >
        {galeria.map((g, i) => (
          <div
            key={g.key}
            className={`relative w-[88%] shrink-0 snap-center overflow-hidden rounded-3xl bg-selva-50 sm:w-auto ${i === 0 ? 'reveal sm:col-span-3 sm:row-span-2' : ''}`}
            data-reveal="zoom"
            style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
          >
            <Foto {...g.props} sizes={i === 0 ? '(min-width: 640px) 75vw, 88vw' : '(min-width: 640px) 25vw, 88vw'} prioridad={i === 0} ansiosa={i < 3} className="transition-transform duration-700 hover:scale-105" />
            {galeria.length > 1 && (
              <span className="absolute right-3 bottom-3 rounded-full bg-selva-950/60 px-2.5 py-1 text-xs font-semibold text-white sm:hidden" aria-hidden>
                {i + 1}/{galeria.length}
              </span>
            )}
          </div>
        ))}
      </div>
      {s.media[0]?.credit && <p className="mt-2 text-xs text-pizarra">{s.media[0].credit}</p>}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-selva-100 px-3 py-1 text-xs font-semibold text-selva-800">{nombreCategoria(s.category, idioma)}</span>
            {s.isDemo && <DemoBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-selva-900 sm:text-4xl">{s.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-pizarra">
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-tierra-500" aria-hidden />{s.destination.name}, {s.destination.department}</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4 text-tierra-500" aria-hidden />{formatDuration(s.durationMinutes, idioma)}</span>
            <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 text-tierra-500" aria-hidden />{tr(`Hasta ${s.maxParticipantsPerBooking} por reserva`, `Up to ${s.maxParticipantsPerBooking} per booking`)}</span>
            {s.reviewCount > 0 && s.ratingAverage && (
              <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-miel-500 text-miel-500" aria-hidden />{s.ratingAverage.toFixed(1)} ({s.reviewCount} {tr('reseñas verificadas', 'verified reviews')})</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2"><FavoriteButton serviceId={s.id} initial={isFav} loggedIn={!!user} municipio={{ slug: s.destination.slug, name: s.destination.name }} slug={s.slug} /><AgregarAViaje kind="EXPERIENCE" slug={s.slug} municipio={s.destination.slug} nombreMunicipio={s.destination.name} /></div>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-selva-900">{tr("Sobre la experiencia", "About the experience")}</h2>
            <div className="mt-3 space-y-3 whitespace-pre-line text-pizarra">{s.description}</div>
          </section>

          <section className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="card p-5">
              <h2 className="font-semibold text-selva-900">{tr("Incluye", "Included")}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {s.includes.length ? s.includes.map((i) => <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-selva-700" aria-hidden />{i}</li>) : <li className="text-pizarra">{tr("Sin información", "No information")}</li>}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="font-semibold text-selva-900">{tr("No incluye", "Not included")}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {s.excludes.length ? s.excludes.map((i) => <li key={i} className="flex gap-2"><X className="h-4 w-4 shrink-0 text-coral-600" aria-hidden />{i}</li>) : <li className="text-pizarra">{tr("Sin información", "No information")}</li>}
              </ul>
            </div>
          </section>

          <section className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold text-selva-900">{tr("Requisitos", "Requirements")}</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-pizarra">
                {s.minAge ? <li>{tr(`Edad mínima: ${s.minAge} años`, `Minimum age: ${s.minAge}`)}</li> : null}
                {s.requirements.map((r) => <li key={r}>{r}</li>)}
                {!s.minAge && s.requirements.length === 0 && <li>{tr("Sin requisitos especiales", "No special requirements")}</li>}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-selva-900">{tr("Punto de encuentro", "Meeting point")}</h2>
              <p className="mt-3 text-sm text-pizarra">{s.meetingPoint}</p>
            </div>
          </section>

          <section className="mt-8 rounded-2xl bg-miel-100 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-selva-900"><ShieldCheck className="h-5 w-5" aria-hidden />{tr('Política de cancelación: ', 'Cancellation policy: ')}{idioma === 'en' ? CANCELLATION_LABELS_EN[s.cancellationPolicy] : LBL.cancellationPolicy[s.cancellationPolicy]}</h2>
            <p className="mt-2 text-sm text-selva-900/80">{describeCancellationPolicy(s.cancellationPolicy, idioma)}</p>
            <Link href="/legal/cancelaciones" className="mt-2 inline-block text-sm font-medium underline">{tr("Ver política completa", "See full policy")}</Link>
          </section>

          <section className="mt-8 card p-5">
            <h2 className="font-semibold text-selva-900">{tr("Ofrecido por", "Offered by")}</h2>
            <Link href={`/operadores/${s.provider.slug}`} className="mt-2 inline-block text-lg font-semibold text-tierra-600 hover:underline">{s.provider.businessName}</Link>
            <p className="mt-1 text-sm text-pizarra">
              {s.provider.rntVerified ? tr('Registro Nacional de Turismo verificado por TravelCol.', 'National Tourism Registry (RNT) verified by TravelCol.') : tr('RNT pendiente de verificación.', 'RNT pending verification.')}
            </p>
          </section>

          {otras.length > 0 && (
            <section className="mt-10" aria-labelledby="otras-experiencias" data-testid="otras-experiencias">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="otras-experiencias" className="text-xl font-semibold text-selva-900">{tr(`Otras experiencias en ${s.destination.name} y cerca`, `More experiences in and near ${s.destination.name}`)}</h2>
                <Link href={`/destinos/${s.destination.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-naranja-700 hover:underline">
                  {tr(`Ver todo en ${s.destination.name}`, `See all in ${s.destination.name}`)}<ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {otras.map((o) => <ServiceCard key={o.id} service={o} />)}
              </div>
            </section>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingWidget
            serviceId={s.id}
            slug={s.slug}
            priceCop={s.priceCop}
            promo={s.promo}
            minParticipants={s.minParticipants}
            maxParticipants={s.maxParticipantsPerBooking}
            policy={s.cancellationPolicy}
            loggedIn={!!user}
          />
          <p className="mt-3 text-center text-xs text-pizarra">{tr(`Desde ${formatCOP(s.priceCop)} por persona · Precios en COP`, `From ${formatCOP(s.priceCop)} per person · Prices in COP`)}</p>
        </aside>
      </div>
    </div>
  );
}
