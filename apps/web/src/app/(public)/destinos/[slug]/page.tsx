import { MapaSitios } from '@/components/destinos/MapaSitios';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarHeart, Clock, Landmark, MapPin, PartyPopper, Sun } from 'lucide-react';
import type { Paginated, ServiceCardDto } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { MapaNegocios } from '@/components/negocios/MapaNegocios';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import type { BusinessCategoryRow, BusinessPublic, Paged, BusinessPin } from '@/lib/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { TornEdge } from '@/components/ui/TornEdge';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { destinoEditorial, NOTA_TIEMPO } from '@/lib/destinos';
import { fotoUrl } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';

interface Destination { slug: string; name: string; department: string; summary: string; description: string; isPilot: boolean }
import { getT } from '@/lib/i18n/server';
import { HISTORIAS } from '@/lib/historia';

type Params = { params: Promise<{ slug: string }> };

const load = (slug: string) => (/^[a-z0-9-]{2,80}$/.test(slug) ? apiGetOrNull<Destination>(`/destinations/${slug}`, { auth: false, revalidate: 300 }) : null);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return { title: 'Destino no encontrado' };
  const ed = destinoEditorial(d.slug);
  const titulo = `Qué hacer en ${d.name}, ${d.department}: planes y tours`;
  return {
    title: titulo,
    description: `${d.summary} ${ed.desdeBogota ? `Está ${ed.desdeBogota}.` : ''} Reserva experiencias con anfitriones locales.`.trim(),
    alternates: { canonical: `/destinos/${d.slug}` },
    openGraph: { url: `/destinos/${d.slug}`, title: titulo, description: d.summary, images: [{ url: fotoUrl(ed.fotos[0], 1200), alt: ed.fotos[0].alt }] },
  };
}

export default async function DestinationPage({ params }: Params) {
  const t = await getT();
  const { slug } = await params;
  const d = await load(slug);
  if (!d) notFound();
  const ed = destinoEditorial(d.slug);
  const [services, businesses, businessCategories, pins] = await Promise.all([
    apiGetOrNull<Paginated<ServiceCardDto>>(`/services?destination=${d.slug}&pageSize=24`, { auth: false, revalidate: 60 }),
    apiGetOrNull<Paged<BusinessPublic>>(`/businesses?destination=${d.slug}&pageSize=9`, { auth: false, revalidate: 60 }),
    apiGetOrNull<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    apiGetOrNull<BusinessPin[]>(`/businesses/map?destination=${d.slug}`, { auth: false, revalidate: 60 }),
  ]);
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'TouristDestination',
            name: `${d.name}, ${d.department}`,
            description: d.description,
            url: abs(`/destinos/${d.slug}`),
            image: ed.fotos.map((f) => fotoUrl(f, 1200)),
            touristType: ['Ecoturismo', 'Turismo rural', 'Turismo de aventura', 'Turismo cultural'],
            ...(ed.geo ? { geo: { '@type': 'GeoCoordinates', latitude: ed.geo.lat, longitude: ed.geo.lng } } : {}),
            includesAttraction: (ed.sitios.length ? ed.sitios.map((x) => x.nombre) : ed.imperdibles).map((name) => ({ '@type': 'TouristAttraction', name })),
            containedInPlace: { '@type': 'AdministrativeArea', name: `${d.department}, Colombia` },
          },
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Municipios', ruta: '/destinos' },
            { nombre: d.name, ruta: `/destinos/${d.slug}` },
          ]),
        ]}
      />
      {/* Héroe con foto del destino */}
      <section className="relative isolate flex min-h-[420px] items-end overflow-hidden pt-16 pb-20 text-white sm:min-h-[520px]">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <Foto foto={ed.fotos[0]} sizes="100vw" prioridad className="animate-acercamiento" />
          <div className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/30 to-selva-950/20" aria-hidden />
        </div>
        <div className="container-tc">
          <nav aria-label={t('Ruta de navegación')} className="animate-subir mb-3 text-sm text-white/80">
            <Link href="/destinos" className="hover:underline">{t('Destinos')}</Link> / <span className="text-white">{d.name}</span>
          </nav>
          <p className="animate-subir script text-4xl text-naranja-200" style={{ '--delay': '100ms' } as React.CSSProperties}>
            {t(d.isPilot ? t('Destino TravelCol') : t('Destino'))}
          </p>
          <h1 className="animate-subir text-4xl font-bold sm:text-6xl" style={{ '--delay': '200ms' } as React.CSSProperties}>
            {d.name}, {d.department}
          </h1>
          <p className="animate-subir mt-3 flex flex-wrap gap-4 text-sm font-medium text-white/90" style={{ '--delay': '300ms' } as React.CSSProperties}>
            {ed.clima && <span className="inline-flex items-center gap-1"><Sun className="h-4 w-4" aria-hidden />{t('Clima {c}', { c: t(ed.clima.toLowerCase()) })}</span>}
            {ed.desdeBogota && <span className="inline-flex items-center gap-1" title={NOTA_TIEMPO}><Clock className="h-4 w-4" aria-hidden />{t(ed.desdeBogota)}</span>}
          </p>
        </div>
        <TornEdge position="bottom" color="#fffaf5" />
      </section>

      <section className="container-tc grid gap-10 overflow-x-clip py-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="reveal" data-reveal="left">
          <p className="eyebrow">{t('Conoce {nombre}', { nombre: d.name })}</p>
          <h2 className="text-2xl font-bold text-selva-900 sm:text-3xl">{t(d.summary)}</h2>
          <p className="mt-4 whitespace-pre-line text-pizarra">{t(d.description)}</p>
          {ed.imperdibles.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold text-selva-900">{t('Imperdibles')}</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {ed.imperdibles.map((x) => (
                  <li key={x} className="flex items-center gap-2 text-sm text-tinta">
                    <MapPin className="h-4 w-4 shrink-0 text-naranja-600" aria-hidden />
                    {t(x)}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6 rounded-2xl bg-miel-100 p-5 text-sm text-tinta">
            <p className="font-semibold">{t('Consejos de viaje')}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{t('Lleva protector solar, repelente e hidratación.')}</li>
              <li>{t('Usa calzado antideslizante para senderos, quebradas y cascadas.')}</li>
              <li>{t('Las condiciones de cada experiencia aparecen en su ficha antes de pagar.')}</li>
            </ul>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {HISTORIAS[d.slug] && (
              <Link href={`/historia/${d.slug}`} className="chip"><Landmark className="h-4 w-4 text-naranja-600" aria-hidden />{t('Historia de {nombre}', { nombre: d.name })}</Link>
            )}
            <Link href={`/eventos?municipio=${d.slug}`} className="chip"><CalendarHeart className="h-4 w-4 text-naranja-600" aria-hidden />{t('Eventos en {nombre}', { nombre: d.name })}</Link>
            <Link href={`/fiestas?municipio=${d.slug}`} className="chip"><PartyPopper className="h-4 w-4 text-naranja-600" aria-hidden />{t('Fiestas')}</Link>
          </div>
        </div>
        <div className="grid h-[420px] grid-cols-2 grid-rows-2 gap-4">
          {ed.fotos.map((f, i) => (
            <div
              key={f.id}
              className={`reveal relative overflow-hidden shadow-tarjeta ${i === 0 ? 'col-span-2 rounded-3xl' : i === 1 ? 'rounded-[999px]' : 'rounded-3xl'}`}
              data-reveal="zoom"
              style={{ '--reveal-delay': `${i * 120}ms` } as React.CSSProperties}
            >
              <Foto foto={f} sizes={i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'} className="transition-transform duration-700 hover:scale-105" />
            </div>
          ))}
        </div>
      </section>

      {ed.sitios.length > 0 && (
        <section className="container-tc pb-16" aria-labelledby="sitios-municipio">
          <div className="reveal">
            <p className="eyebrow">{t('Qué visitar')}</p>
            <h2 id="sitios-municipio" className="text-2xl font-bold text-selva-900 sm:text-3xl">{t('Sitios turísticos de {nombre}', { nombre: d.name })}</h2>
            <p className="mt-2 max-w-2xl text-pizarra">{t('Cascadas, miradores, historia y sabores del municipio. Horarios, tarifas y accesos cambian: confírmalos con la alcaldía o con un guía local antes de ir.')}</p>
          </div>
          <MapaSitios sitios={ed.sitios} centro={ed.geo} municipio={d.name} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ed.sitios.map((x, i) => (
              <li
                key={x.nombre}
                className="reveal rounded-2xl bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5 transition hover:ring-naranja-500"
                style={{ '--reveal-delay': `${(i % 3) * 90}ms` } as React.CSSProperties}
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-naranja-50 px-2.5 py-0.5 text-xs font-semibold text-naranja-800">{t(x.tipo)}</span>
                <h3 className="mt-2 flex items-start gap-1.5 font-semibold text-selva-900">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-naranja-600" aria-hidden />{t(x.nombre)}
                </h3>
                <p className="mt-1.5 text-sm text-pizarra">{t(x.detalle)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-tc pb-16" aria-labelledby="negocios-municipio">
        <div className="reveal flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">{t('Comercio local')}</p>
            <h2 id="negocios-municipio" className="text-2xl font-bold text-selva-900 sm:text-3xl">{t('Negocios en {nombre}', { nombre: d.name })}</h2>
            <p className="mt-1 text-pizarra">{t('Con horario, dirección y WhatsApp para que llegues sin perder tiempo.')}</p>
          </div>
          <Link href={`/negocios?destination=${d.slug}`} className="btn-ghost shrink-0">{t('Ver todos en {nombre}', { nombre: d.name })}</Link>
        </div>
        {businessCategories && businessCategories.length > 0 && (
          <nav aria-label={t('Tipos de negocio en {nombre}', { nombre: d.name })} className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            {businessCategories.map((c) => (
              <Link key={c.slug} href={`/negocios?destination=${d.slug}&category=${c.slug}`} className="chip">
                <BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" />
                {t(c.name)}
              </Link>
            ))}
          </nav>
        )}
        {pins && pins.length > 0 && (
          <MapaNegocios pins={pins} className="reveal mt-6" alto="h-[360px] sm:h-[440px]" titulo={`Mapa de negocios en ${d.name}`} />
        )}
        {businesses && businesses.items.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.items.map((b, i) => (
              <div key={b.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 120}ms` } as React.CSSProperties}>
                <BusinessCard business={b} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState title={t('Aún no hay negocios publicados en {p0}', { p0: d.name })} action={<Link href="/para-negocios" className="btn-primary">{t('Publica tu negocio')}</Link>}>
              {t('¿Tienes una tienda, droguería, panadería u hospedaje aquí? Sé el primero en aparecer.')}
            </EmptyState>
          </div>
        )}
      </section>

      <section className="container-tc">
        <h2 className="reveal text-2xl font-bold text-selva-900 sm:text-3xl">{t('Experiencias en {nombre}', { nombre: d.name })}</h2>
        {services && services.items.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.items.map((s, i) => (
              <div key={s.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 120}ms` } as React.CSSProperties}>
                <ServiceCard service={s} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6"><EmptyState title={t('Aún no hay experiencias publicadas')}>Estamos verificando a los primeros anfitriones de {d.name}.</EmptyState></div>
        )}
      </section>
    </>
  );
}
