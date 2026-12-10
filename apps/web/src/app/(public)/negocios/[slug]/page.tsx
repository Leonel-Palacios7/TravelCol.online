import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import {
  ChevronRight,
  Clock,
  Globe,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import type {
  BusinessPublic,
  BusinessReviewPage,
  LodgingCancellation,
  LodgingRoomPublic,
} from '@/lib/types';
import { ReservaHospedaje } from '@/components/hospedaje/ReservaHospedaje';
import { hoursJsonLd, FREE_PLAN_SLUG } from '@travelcol/contracts';
import { getSession } from '@/lib/session';
import { HoursWeek, OpenNowBadge } from '@/components/negocios/Horario';
import { FavoritoNegocio } from '@/components/negocios/FavoritoNegocio';
import { CompartirNegocio } from '@/components/negocios/CompartirNegocio';
import { EscribirNegocio } from '@/components/confianza/EscribirNegocio';
import { ReportarNegocio } from '@/components/confianza/ReportarNegocio';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';
import { RegistrarVisto, VistosRecientes } from '@/components/negocios/VistosRecientes';
import { MapaNegocios } from '@/components/negocios/MapaNegocios';
import { ResenaForm } from '@/components/negocios/ResenaForm';
import { Resenas } from '@/components/negocios/Resenas';
import { ResumenCalificacion } from '@/components/negocios/Estrellas';
import { fotoNegocio, fotoUrl, galeriaAmpliadaNegocio } from '@/lib/fotos';
import { destinoEditorial } from '@/lib/destinos';
import { formatCOP, formatPhone } from '@/lib/format';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { GaleriaNegocio } from '@/components/negocios/GaleriaNegocio';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { dominio } from '@/lib/dominio';
import { getT } from '@/lib/i18n/server';

/** Tipo schema.org más preciso por categoría, para resultados enriquecidos de negocio local. */
const TIPO_SCHEMA: Record<string, string> = {
  'tiendas-de-barrio': 'ConvenienceStore',
  droguerias: 'Pharmacy',
  'hoteles-y-hospedajes': 'Hotel',
  licoreras: 'LiquorStore',
  panaderias: 'Bakery',
  supermercados: 'GroceryStore',
  restaurantes: 'Restaurant',
  cafeterias: 'CafeOrCoffeeShop',
  ferreterias: 'HardwareStore',
};

const load = cache((slug: string) =>
  apiGetOrNull<BusinessPublic>(`/businesses/${encodeURIComponent(slug)}`, {
    auth: false,
    revalidate: 15,
  }),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const b = await load((await params).slug);
  if (!b) return { title: 'Negocio no disponible', robots: { index: false } };
  const titulo = `${b.name} · ${b.category.name} en ${b.destination.name}`;
  const descripcion = b.description.slice(0, 155);
  const imagen = fotoUrl(fotoNegocio(b.category.slug, b.slug), 1200);
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: `/negocios/${b.slug}` },
    openGraph: {
      title: titulo,
      description: descripcion,
      url: abs(`/negocios/${b.slug}`),
      images: [{ url: imagen, width: 1200, height: 800 }],
    },
    robots: b.isDemo ? { index: false } : undefined,
  };
}

const digitos = (t: string) => t.replace(/\D/g, '').replace(/^57/, '');

export default async function NegocioPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getT();
  const b = await load((await params).slug);
  if (!b) notFound();
  const [user, resenas, hospedaje] = await Promise.all([
    getSession(),
    apiGetOrNull<BusinessReviewPage>(
      `/businesses/${encodeURIComponent(b.slug)}/reviews?pageSize=20`,
      { auth: false },
    ),
    b.category.supportsLodging
      ? apiGetOrNull<{ rooms: LodgingRoomPublic[]; cancellation: LodgingCancellation }>(
          `/businesses/${encodeURIComponent(b.slug)}/rooms`,
          { auth: false, revalidate: 60 },
        )
      : Promise.resolve(null),
  ]);
  const foto = fotoNegocio(b.category.slug, b.slug);
  const fotos = galeriaAmpliadaNegocio(
    b.category.slug,
    b.slug,
    destinoEditorial(b.destination.slug).fotos,
  );
  const tel = `+57${digitos(b.phone)}`;
  const wa = b.whatsapp
    ? `https://wa.me/57${digitos(b.whatsapp)}?text=${encodeURIComponent(`Hola, los encontré en TravelCol.online. Quisiera información sobre ${b.name}.`)}`
    : null;
  const web = b.isOnline ? dominio(b.website) : null;
  // El enlace al sitio web o red social es del plan Destacado o Premium (los negocios en línea siempre lo muestran).
  const muestraWeb = !!b.website && (b.isOnline || b.plan.slug !== FREE_PLAN_SLUG);
  const direccion = [
    b.address,
    b.neighborhood,
    `${b.destination.name}, ${b.destination.department}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const consulta = b.location
    ? `${b.location.lat},${b.location.lng}`
    : `${b.name}, ${b.address}, ${b.destination.name}, ${b.destination.department}, Colombia`;
  const mapa = `https://www.openstreetmap.org/${b.location ? `?mlat=${b.location.lat}&mlon=${b.location.lng}#map=17/${b.location.lat}/${b.location.lng}` : `search?query=${encodeURIComponent(consulta)}`}`;
  const comoLlegar = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(consulta)}`;

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': TIPO_SCHEMA[b.category.slug] ?? 'LocalBusiness',
            name: b.name,
            description: b.description,
            url: abs(`/negocios/${b.slug}`),
            image: fotoUrl(foto, 1200),
            telephone: tel,
            address: {
              '@type': 'PostalAddress',
              streetAddress: b.address,
              addressLocality: b.destination.name,
              addressRegion: b.destination.department,
              addressCountry: 'CO',
            },
            ...(muestraWeb && b.website ? { sameAs: [b.website] } : {}),
            ...(b.lodgingFromCop
              ? { priceRange: `Desde ${formatCOP(b.lodgingFromCop)} por noche` }
              : {}),
            ...(b.location
              ? {
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: b.location.lat,
                    longitude: b.location.lng,
                  },
                }
              : {}),
            ...(b.weeklyHours?.length
              ? { openingHoursSpecification: hoursJsonLd(b.weeklyHours) }
              : {}),
            ...(b.rating.count && !b.isDemo
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: b.rating.avg.toFixed(1),
                    reviewCount: b.rating.count,
                    bestRating: 5,
                    worstRating: 1,
                  },
                }
              : {}),
          },
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Comercio local', ruta: '/negocios' },
            { nombre: b.category.name, ruta: `/negocios?category=${b.category.slug}` },
            { nombre: b.name, ruta: `/negocios/${b.slug}` },
          ]),
        ]}
      />
      <RegistrarVisto
        slug={b.slug}
        nombre={b.name}
        categoria={b.category.name}
        categoriaSlug={b.category.slug}
        municipio={b.destination.name}
      />
      <section className="entrada container-tc pt-8">
        <nav
          aria-label={t('Migas de pan')}
          className="flex flex-wrap items-center gap-1 text-sm text-pizarra"
        >
          <Link href="/negocios" className="hover:text-selva-900 hover:underline">
            {t('Comercio local')}
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden />
          <Link
            href={`/negocios?category=${b.category.slug}`}
            className="hover:text-selva-900 hover:underline"
          >
            {t(b.category.name)}
          </Link>
        </nav>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-selva-900 sm:text-4xl">{b.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-pizarra">
              <span className="inline-flex items-center gap-1.5">
                <BusinessIcon icon={b.category.icon} className="h-4 w-4 text-naranja-600" />
                {t(b.category.name)}
              </span>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden />
                {b.neighborhood ? `${t(b.neighborhood)}, ` : ''}
                {b.destination.name}
              </span>
              {web && (
                <span className="inline-flex items-center gap-1 rounded-full bg-anil-100 px-2.5 py-0.5 text-xs font-semibold text-anil-700">
                  <Globe className="h-3.5 w-3.5" aria-hidden />
                  {t('En línea · {web}', { web })}
                </span>
              )}
              <ResumenCalificacion rating={b.rating} />
              {b.verified && <SelloVerificado className="px-2.5 py-0.5" />}
              {b.rnt && (
                <span
                  className="rounded-full bg-selva-50 px-2.5 py-0.5 text-xs font-semibold text-selva-900"
                  title={t('Registro Nacional de Turismo verificado')}
                >
                  RNT {b.rnt}
                </span>
              )}
              {b.plan.isFeatured && (
                <span className="rounded-full bg-naranja-100 px-2.5 py-0.5 text-xs font-semibold text-naranja-800">
                  {t('Destacado')}
                </span>
              )}
              {b.isDemo && <DemoBadge />}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <FavoritoNegocio businessId={b.id} nombre={b.name} municipio={b.destination} conTexto />
            <CompartirNegocio nombre={b.name} />
          </div>
        </div>
        {fotos.length >= 2 ? (
          <GaleriaNegocio fotos={fotos} nombre={b.name} className="mt-6" />
        ) : (
          <div className="relative mt-6 h-72 overflow-hidden rounded-3xl">
            <Foto foto={foto} sizes="100vw" prioridad />
          </div>
        )}
      </section>

      <section className="container-tc grid gap-10 overflow-x-clip py-10 lg:grid-cols-[1fr_340px]">
        <div className="reveal divide-y divide-selva-900/10 [&>*]:py-8 [&>*:first-child]:pt-0">
          <div>
            <h2 className="text-xl font-semibold text-selva-900">{t('Sobre el negocio')}</h2>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-tinta/90">
              {t(b.description)}
            </p>
            {b.category.adultsOnly && (
              <p className="mt-6 flex items-start gap-2 rounded-xl bg-coral-600/5 p-4 text-sm text-coral-600">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {t('Venta exclusiva para mayores de 18 años. El consumo de alcohol en exceso es perjudicial para la salud (Ley 124 de 1994).')}
              </p>
            )}
          </div>
          {b.category.supportsLodging && !b.lodgingEnabled && (
            <p className="rounded-xl bg-miel-100 p-4 text-sm text-tinta">
              {t('Las reservas en línea de este hospedaje estarán disponibles cuando verifiquemos su Registro Nacional de Turismo (RNT), como exige la Ley 2068 de 2020. Mientras tanto, contáctalo directamente.')}
            </p>
          )}
          {hospedaje && hospedaje.rooms.length > 0 && (
            <ReservaHospedaje
              slug={b.slug}
              nombre={b.name}
              loggedIn={!!user}
              rooms={hospedaje.rooms}
              cancelacion={hospedaje.cancellation}
            />
          )}

          {b.weeklyHours?.length ? (
            <section aria-labelledby="horario-titulo">
              <h2 id="horario-titulo" className="text-xl font-semibold text-selva-900">
                {t('Horario de atención')}
              </h2>
              <p className="mt-1 text-xs text-pizarra">
                {t('Hora de Colombia. Festivos: confirma con el negocio.')}
              </p>
              <div className="mt-3">
                <HoursWeek hours={b.weeklyHours} />
              </div>
            </section>
          ) : null}

          {b.location && (
            <section aria-labelledby="ubicacion-titulo">
              <h2 id="ubicacion-titulo" className="text-xl font-semibold text-selva-900">
                {t('Ubicación')}
              </h2>
              <MapaNegocios
                className="mt-3"
                alto="h-72"
                titulo={t('Ubicación de {nombre}', { nombre: b.name })}
                pins={[
                  {
                    slug: b.slug,
                    name: b.name,
                    lat: b.location.lat,
                    lng: b.location.lng,
                    address: b.address,
                    rating: b.rating,
                    category: b.category,
                  },
                ]}
              />
            </section>
          )}

          <section aria-labelledby="resenas-titulo" id="resenas">
            <h2 id="resenas-titulo" className="text-xl font-semibold text-selva-900">
              {t('Reseñas de visitantes')}
            </h2>
            <div className="mt-4 space-y-6">
              {resenas && <Resenas data={resenas} rating={b.rating} />}
              <ResenaForm
                businessId={b.id}
                nombre={b.name}
                loggedIn={!!user}
                next={`/negocios/${b.slug}#resenas`}
              />
            </div>
          </section>

          <div>
            <p className="text-xs text-pizarra">
              {t('La información la publica el propio negocio y TravelCol.online la revisa antes de mostrarla. Confirma precios, horarios y disponibilidad directamente con el comercio.')}
              {b.verified ? t(' El sello «Verificado» indica que revisamos sus documentos legales (RUT, Cámara de Comercio o RNT).') : ''}
            </p>
            <div className="mt-3">
              <ReportarNegocio
                businessId={b.id}
                nombre={b.name}
                loggedIn={!!user}
                next={`/negocios/${b.slug}`}
              />
            </div>
          </div>
        </div>

        <aside className="reveal" data-reveal="right">
          <div className="space-y-4 rounded-3xl bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 lg:sticky lg:top-24">
            <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} className="text-sm" />
            {b.lodgingFromCop && (
              <a
                href="#hospedaje"
                className="block rounded-xl bg-naranja-50 p-3 text-center ring-1 ring-naranja-200 transition hover:bg-naranja-100"
              >
                <span className="block text-xs text-pizarra">{t('Habitaciones desde')}</span>
                <span className="text-xl font-bold text-selva-900">
                  {formatCOP(b.lodgingFromCop)}
                </span>
                <span className="text-xs text-pizarra"> {t('/ noche')}</span>
                <span className="mt-1 block text-sm font-semibold text-naranja-700">
                  {t('Ver disponibilidad y reservar')}
                </span>
              </a>
            )}
            {web && b.website && (
              <a
                href={b.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn w-full bg-anil-600 text-white hover:bg-anil-700"
              >
                <Globe className="h-4 w-4" aria-hidden />
                {t('Visitar {web}', { web })}
              </a>
            )}
            <a href={`tel:${tel}`} className="btn-primary w-full">
              <Phone className="h-4 w-4" aria-hidden />
              {t('Llamar {tel}', { tel: formatPhone(b.phone) })}
            </a>
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn w-full bg-selva-100 text-selva-900 hover:bg-selva-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {t('Escribir por WhatsApp')}
              </a>
            )}
            <EscribirNegocio
              businessId={b.id}
              nombre={b.name}
              loggedIn={!!user}
              next={`/negocios/${b.slug}`}
              responseMinutes={b.responseMinutes}
              responseRate={b.responseRate}
            />
            <dl className="space-y-3 border-t border-selva-900/10 pt-4 text-sm">
              {(!b.isOnline || b.address) && (
                <div className="flex gap-2">
                  <dt>
                    <MapPin className="h-4 w-4 text-naranja-600" aria-label={t('Dirección')} />
                  </dt>
                  <dd>
                    {direccion}
                    <br />
                    <span className="mt-1 flex flex-wrap gap-x-3">
                      <a
                        href={mapa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-naranja-700 underline"
                      >
                        {t('Ver en el mapa')}
                      </a>
                      <a
                        href={comoLlegar}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-naranja-700 underline"
                      >
                        {t('Cómo llegar')}
                      </a>
                    </span>
                  </dd>
                </div>
              )}
              {b.openingHours && (
                <div className="flex gap-2">
                  <dt>
                    <Clock className="h-4 w-4 text-naranja-600" aria-label={t('Horario')} />
                  </dt>
                  <dd>
                    {b.openingHours}
                    {b.weeklyHours?.length ? (
                      <a href="#horario-titulo" className="ml-1 text-naranja-700 underline">
                        {t('Ver por día')}
                      </a>
                    ) : null}
                  </dd>
                </div>
              )}
              {muestraWeb && b.website && (
                <div className="flex gap-2">
                  <dt>
                    <Globe className="h-4 w-4 text-naranja-600" aria-label={t('Sitio web')} />
                  </dt>
                  <dd>
                    <a
                      href={b.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="break-all text-naranja-700 underline"
                    >
                      {b.website.replace(/^https:\/\//, '')}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </section>
      <VistosRecientes excluir={b.slug} className="container-tc pb-12" />
    </>
  );
}
