import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, Check, Clock, MapPin, ShieldCheck, Star, Users, X } from 'lucide-react';
import { LABELS, describeCancellationPolicy, type Paginated, type ServiceCardDto, type ServiceDetailDto } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import { getSession } from '@/lib/session';
import { formatCOP, formatDuration } from '@/lib/format';
import { BookingWidget } from '@/components/booking/BookingWidget';
import { FavoriteButton } from '@/components/booking/FavoriteButton';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { FOTO_CATEGORIA } from '@/lib/fotos';
import { DESTINOS, destinoEditorial } from '@/lib/destinos';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { abs, migasJsonLd } from '@/lib/seo';

import { getT, getIdioma } from '@/lib/i18n/server';

type Params = { params: Promise<{ slug: string }> };

const MAX_OTRAS = 4;

/** Distancia aproximada en km entre dos puntos (haversine). */
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

/** Otras experiencias del mismo municipio; si no alcanzan, las de los municipios más cercanos. */
async function otrasExperiencias(s: ServiceDetailDto): Promise<ServiceCardDto[]> {
  const centro = destinoEditorial(s.destination.slug).geo;
  const cercanos = centro
    ? Object.entries(DESTINOS)
        .filter(([slug, d]) => slug !== s.destination.slug && d.geo)
        .sort(([, a], [, b]) => km(centro, a.geo!) - km(centro, b.geo!))
        .map(([slug]) => slug)
    : [];
  const out: ServiceCardDto[] = [];
  for (const slug of [s.destination.slug, ...cercanos]) {
    if (out.length >= MAX_OTRAS) break;
    const r = await apiGetOrNull<Paginated<ServiceCardDto>>(`/services?destination=${slug}&pageSize=8`, { auth: false, revalidate: 60 });
    for (const x of r?.items ?? []) {
      if (x.id !== s.id && !out.some((o) => o.id === x.id) && out.length < MAX_OTRAS) out.push(x);
    }
  }
  return out;
}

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
  const idioma = await getIdioma();
  const t = await getT();
  const { slug } = await params;
  const s = await load(slug);
  if (!s) notFound();
  const [user, otras] = await Promise.all([getSession(), otrasExperiencias(s)]);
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
      '@type': 'Offer',
      price: s.priceCop,
      priceCurrency: 'COP',
      availability: 'https://schema.org/InStock',
      url: abs(`/experiencias/${s.slug}`),
      ...(s.discountEndsAt ? { priceValidUntil: s.discountEndsAt.slice(0, 10) } : {}),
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
      <nav aria-label={t('Ruta de navegación')} className="mb-4 text-sm text-pizarra">
        <Link href="/experiencias" className="hover:underline">{t('Experiencias')}</Link> /{' '}
        <Link href={`/destinos/${s.destination.slug}`} className="hover:underline">{s.destination.name}</Link> /{' '}
        <span className="text-selva-900">{t(s.title)}</span>
      </nav>

      {s.isDemo && (
        <div role="note" className="mb-6 flex gap-3 rounded-2xl border border-anil-600/20 bg-anil-100 p-4 text-sm text-anil-600">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          <p><strong>{t('Experiencia de demostración.')}</strong> {t('Publicada para probar la plataforma: el proveedor no es real y el precio es ilustrativo. No uses datos de pago reales.')}</p>
        </div>
      )}

      {/* Galería: fotos del anfitrión; si tiene menos de 3, se completa con fotos del destino. */}
      <div className="grid h-[260px] gap-3 sm:h-[420px] sm:grid-cols-4 sm:grid-rows-2">
        {galeria.map((g, i) => (
          <div
            key={g.key}
            className={`reveal relative overflow-hidden rounded-3xl bg-selva-50 ${i === 0 ? 'sm:col-span-3 sm:row-span-2' : 'hidden sm:block'}`}
            data-reveal="zoom"
            style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
          >
            <Foto {...g.props} sizes={i === 0 ? '(min-width: 640px) 75vw, 100vw' : '25vw'} prioridad={i === 0} className="transition-transform duration-700 hover:scale-105" />
          </div>
        ))}
      </div>
      {s.media[0]?.credit && <p className="mt-2 text-xs text-pizarra">{idioma === 'en' ? s.media[0].credit.replace(/^Foto:? (?:de )?(.+) en Unsplash$/, 'Photo: $1 on Unsplash') : s.media[0].credit}</p>}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-selva-100 px-3 py-1 text-xs font-semibold text-selva-800">{t(s.category.name)}</span>
            {s.isDemo && <DemoBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-selva-900 sm:text-4xl">{t(s.title)}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-pizarra">
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-tierra-500" aria-hidden />{s.destination.name}, {s.destination.department}</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4 text-tierra-500" aria-hidden />{formatDuration(s.durationMinutes, idioma)}</span>
            <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 text-tierra-500" aria-hidden />{t('Hasta {n} por reserva', { n: s.maxParticipantsPerBooking })}</span>
            {s.reviewCount > 0 && s.ratingAverage && (
              <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-miel-500 text-miel-500" aria-hidden />{s.ratingAverage.toFixed(1)} ({t('{n} reseñas verificadas', { n: s.reviewCount })})</span>
            )}
          </div>
          <div className="mt-4"><FavoriteButton serviceId={s.id} initial={isFav} loggedIn={!!user} municipio={s.destination} /></div>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-selva-900">{t('Sobre la experiencia')}</h2>
            <div className="mt-3 space-y-3 whitespace-pre-line text-pizarra">{t(s.description)}</div>
          </section>

          <section className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="card p-5">
              <h2 className="font-semibold text-selva-900">{t('Incluye')}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {s.includes.length ? s.includes.map((i) => <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-selva-700" aria-hidden />{t(i)}</li>) : <li className="text-pizarra">{t('Sin información')}</li>}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="font-semibold text-selva-900">{t('No incluye')}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {s.excludes.length ? s.excludes.map((i) => <li key={i} className="flex gap-2"><X className="h-4 w-4 shrink-0 text-coral-600" aria-hidden />{t(i)}</li>) : <li className="text-pizarra">{t('Sin información')}</li>}
              </ul>
            </div>
          </section>

          <section className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold text-selva-900">{t('Requisitos')}</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-pizarra">
                {s.minAge ? <li>{t('Edad mínima: {n} años', { n: s.minAge })}</li> : null}
                {s.requirements.map((r) => <li key={r}>{t(r)}</li>)}
                {!s.minAge && s.requirements.length === 0 && <li>{t('Sin requisitos especiales')}</li>}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-selva-900">{t('Punto de encuentro')}</h2>
              <p className="mt-3 text-sm text-pizarra">{t(s.meetingPoint)}</p>
            </div>
          </section>

          <section className="mt-8 rounded-2xl bg-miel-100 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-selva-900"><ShieldCheck className="h-5 w-5" aria-hidden />{t('Política de cancelación: {p}', { p: t(LABELS.cancellationPolicy[s.cancellationPolicy]) })}</h2>
            <p className="mt-2 text-sm text-selva-900/80">{t(describeCancellationPolicy(s.cancellationPolicy))}</p>
            <Link href="/legal/cancelaciones" className="mt-2 inline-block text-sm font-medium underline">{t('Ver política completa')}</Link>
          </section>

          <section className="mt-8 card p-5">
            <h2 className="font-semibold text-selva-900">{t('Ofrecido por')}</h2>
            <Link href={`/operadores/${s.provider.slug}`} className="mt-2 inline-block text-lg font-semibold text-tierra-600 hover:underline">{s.provider.businessName}</Link>
            <p className="mt-1 text-sm text-pizarra">
              {t(s.provider.rntVerified ? t('Registro Nacional de Turismo verificado por TravelCol.') : t('RNT pendiente de verificación.'))}
            </p>
          </section>

          {otras.length > 0 && (
            <section className="mt-10" aria-labelledby="otras-experiencias">
              <h2 id="otras-experiencias" className="text-xl font-semibold text-selva-900">{t('Otras experiencias en {nombre} y alrededores', { nombre: s.destination.name })}</h2>
              <p className="mt-1 text-sm text-pizarra">{t('Planes en el mismo municipio y en los pueblos más cercanos.')}</p>
              <ul className="mt-4 grid gap-5 sm:grid-cols-2">
                {otras.map((o) => (
                  <li key={o.id}><ServiceCard service={o} /></li>
                ))}
              </ul>
              <Link href={`/experiencias?destination=${s.destination.slug}`} className="btn-ghost mt-5 inline-flex">{t('Ver todas en {nombre}', { nombre: s.destination.name })}</Link>
            </section>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingWidget
            serviceId={s.id}
            slug={s.slug}
            priceCop={s.priceCop}
            listPriceCop={s.listPriceCop}
            discountPercent={s.discountPercent}
            minParticipants={s.minParticipants}
            maxParticipants={s.maxParticipantsPerBooking}
            policy={s.cancellationPolicy}
            loggedIn={!!user}
          />
          <p className="mt-3 text-center text-xs text-pizarra">{t('Desde {precio} por persona · Precios en COP', { precio: formatCOP(s.priceCop) })}</p>
        </aside>
      </div>
    </div>
  );
}
