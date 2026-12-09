import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChevronRight, Clock, Globe, MapPin, MessageCircle, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import type { BusinessPublic, BusinessReviewPage, LodgingCancellation, LodgingRoomPublic } from '@/lib/types';
import { ReservaHospedaje } from '@/components/hospedaje/ReservaHospedaje';
import { hoursJsonLd } from '@travelcol/contracts';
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
import { fotoNegocio, fotoUrl } from '@/lib/fotos';
import { formatCOP, formatPhone } from '@/lib/format';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { GaleriaFotos } from '@/components/negocios/GaleriaFotos';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';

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

const load = cache((slug: string) => apiGetOrNull<BusinessPublic>(`/businesses/${encodeURIComponent(slug)}`, { auth: false, revalidate: 15 }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await load((await params).slug);
  if (!b) return { title: 'Negocio no disponible', robots: { index: false } };
  const titulo = `${b.name} · ${b.category.name} en ${b.destination.name}`;
  const descripcion = b.description.slice(0, 155);
  const imagen = b.cover ? (b.cover.url.startsWith('http') ? b.cover.url : abs(b.cover.url)) : fotoUrl(fotoNegocio(b.category.slug), 1200);
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: `/negocios/${b.slug}` },
    openGraph: { title: titulo, description: descripcion, url: abs(`/negocios/${b.slug}`), images: [{ url: imagen, width: 1200, height: 800 }] },
    robots: b.isDemo ? { index: false } : undefined,
  };
}

const digitos = (t: string) => t.replace(/\D/g, '').replace(/^57/, '');

export default async function NegocioPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await load((await params).slug);
  if (!b) notFound();
  const [user, resenas, hospedaje] = await Promise.all([
    getSession(),
    apiGetOrNull<BusinessReviewPage>(`/businesses/${encodeURIComponent(b.slug)}/reviews?pageSize=20`, { auth: false }),
    b.category.supportsLodging
      ? apiGetOrNull<{ rooms: LodgingRoomPublic[]; cancellation: LodgingCancellation }>(`/businesses/${encodeURIComponent(b.slug)}/rooms`, { auth: false, revalidate: 60 })
      : Promise.resolve(null),
  ]);
  const foto = fotoNegocio(b.category.slug);
  // Portada propia del negocio; si aún no sube fotos, la ilustrativa de su categoría.
  const portada = b.cover;
  const imagenUrl = portada ? (portada.url.startsWith('http') ? portada.url : abs(portada.url)) : fotoUrl(foto, 1200);
  const tel = `+57${digitos(b.phone)}`;
  const wa = b.whatsapp ? `https://wa.me/57${digitos(b.whatsapp)}?text=${encodeURIComponent(`Hola, los encontré en TravelCol.online. Quisiera información sobre ${b.name}.`)}` : null;
  const direccion = [b.address, b.neighborhood, `${b.destination.name}, ${b.destination.department}`].filter(Boolean).join(' · ');
  const consulta = b.location ? `${b.location.lat},${b.location.lng}` : `${b.name}, ${b.address}, ${b.destination.name}, ${b.destination.department}, Colombia`;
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
            image: b.photos.length ? b.photos.map((f) => (f.url.startsWith('http') ? f.url : abs(f.url))) : imagenUrl,
            telephone: tel,
            address: {
              '@type': 'PostalAddress',
              streetAddress: b.address,
              addressLocality: b.destination.name,
              addressRegion: b.destination.department,
              addressCountry: 'CO',
            },
            ...(b.website ? { sameAs: [b.website] } : {}),
            ...(b.lodgingFromCop ? { priceRange: `Desde ${formatCOP(b.lodgingFromCop)} por noche` } : {}),
            ...(b.location ? { geo: { '@type': 'GeoCoordinates', latitude: b.location.lat, longitude: b.location.lng } } : {}),
            ...(b.weeklyHours?.length ? { openingHoursSpecification: hoursJsonLd(b.weeklyHours) } : {}),
            ...(b.rating.count && !b.isDemo ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: b.rating.avg.toFixed(1), reviewCount: b.rating.count, bestRating: 5, worstRating: 1 } } : {}),
          },
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: b.destination.name, ruta: `/destinos/${b.destination.slug}` },
            { nombre: `${b.category.name} en ${b.destination.name}`, ruta: `/directorio/${b.destination.slug}/${b.category.slug}` },
            { nombre: b.name, ruta: `/negocios/${b.slug}` },
          ]),
        ]}
      />
      <RegistrarVisto slug={b.slug} nombre={b.name} categoria={b.category.name} categoriaSlug={b.category.slug} municipio={b.destination.name} foto={portada?.url ?? ''} />
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {portada
            ? <Foto src={portada.url} alt={portada.alt} sizes="100vw" prioridad className="animate-acercamiento" />
            : <Foto foto={foto} sizes="100vw" prioridad className="animate-acercamiento" />}
          <div className="absolute inset-0 bg-gradient-to-t from-selva-950/80 via-selva-950/35 to-selva-950/10" aria-hidden />
        </div>
        <div className="entrada container-tc flex min-h-[340px] flex-col justify-end pt-20 pb-10 text-white sm:min-h-[420px]">
          <nav aria-label="Migas de pan" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-white/85">
            <Link href={`/destinos/${b.destination.slug}`} className="hover:underline">{b.destination.name}</Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link href={`/directorio/${b.destination.slug}/${b.category.slug}`} className="hover:underline">{b.category.name} en {b.destination.name}</Link>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-selva-900">
              <BusinessIcon icon={b.category.icon} className="h-4 w-4 text-naranja-600" />{b.category.name}
            </span>
            {b.verified && <SelloVerificado className="bg-white/95 px-3 py-1" />}
            {b.plan.isFeatured && <span className="rounded-full bg-naranja-500 px-3 py-1 text-xs font-semibold text-tinta">Destacado</span>}
            {b.isDemo && <DemoBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-bold drop-shadow sm:text-5xl">{b.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-white/90"><MapPin className="h-4 w-4" aria-hidden />{b.neighborhood ? `${b.neighborhood}, ` : ''}{b.destination.name}, {b.destination.department}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ResumenCalificacion rating={b.rating} className="rounded-full bg-white/95 px-3 py-1" />
            <FavoritoNegocio businessId={b.id} nombre={b.name} />
            <CompartirNegocio nombre={b.name} />
          </div>
        </div>
      </section>

      <section className="container-tc grid gap-8 overflow-x-clip py-10 lg:grid-cols-[1fr_360px]">
        <div className="reveal">
          {b.photos.length > 0 ? (
            <section className="mb-10" aria-labelledby="fotos-titulo">
              <h2 id="fotos-titulo" className="text-xl font-semibold text-selva-900">Fotos de {b.name}</h2>
              <p className="mt-1 text-sm text-pizarra">Lo que encuentras en el lugar{b.category.supportsLodging ? ': instalaciones y zonas comunes' : ''}.</p>
              <GaleriaFotos fotos={b.photos} titulo={b.name} className="mt-4" />
            </section>
          ) : null}
          <h2 className="text-xl font-semibold text-selva-900">Sobre el negocio</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-tinta/90">{b.description}</p>
          {b.category.adultsOnly && (
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-coral-600/5 p-4 text-sm text-coral-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Venta exclusiva para mayores de 18 años. El consumo de alcohol en exceso es perjudicial para la salud (Ley 124 de 1994).
            </p>
          )}
          {hospedaje && hospedaje.rooms.length > 0 && (
            <ReservaHospedaje slug={b.slug} nombre={b.name} loggedIn={!!user} rooms={hospedaje.rooms} cancelacion={hospedaje.cancellation} />
          )}

          {b.weeklyHours?.length ? (
            <section className="mt-10" aria-labelledby="horario-titulo">
              <h2 id="horario-titulo" className="text-xl font-semibold text-selva-900">Horario de atención</h2>
              <p className="mt-1 text-xs text-pizarra">Hora de Colombia. Festivos: confirma con el negocio.</p>
              <div className="mt-3 overflow-hidden rounded-xl2 bg-white p-2 shadow-tarjeta ring-1 ring-selva-900/5"><HoursWeek hours={b.weeklyHours} /></div>
            </section>
          ) : null}

          {b.location && (
            <section className="mt-10" aria-labelledby="ubicacion-titulo">
              <h2 id="ubicacion-titulo" className="text-xl font-semibold text-selva-900">Ubicación</h2>
              <MapaNegocios
                className="mt-3"
                alto="h-72"
                titulo={`Ubicación de ${b.name}`}
                pins={[{ slug: b.slug, name: b.name, lat: b.location.lat, lng: b.location.lng, address: b.address, rating: b.rating, category: b.category }]}
              />
            </section>
          )}

          <section className="mt-10" aria-labelledby="resenas-titulo" id="resenas">
            <h2 id="resenas-titulo" className="text-xl font-semibold text-selva-900">Reseñas de visitantes</h2>
            <div className="mt-4 space-y-6">
              {resenas && <Resenas data={resenas} rating={b.rating} />}
              <ResenaForm businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}#resenas`} />
            </div>
          </section>

          <p className="mt-8 text-xs text-pizarra">
            La información la publica el propio negocio y TravelCol.online la revisa antes de mostrarla. Confirma precios, horarios y disponibilidad directamente con el comercio.
            {b.verified ? ' El sello «Verificado» indica que revisamos sus documentos legales (RUT, Cámara de Comercio o RNT).' : ''}
          </p>
          <div className="mt-3"><ReportarNegocio businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}`} /></div>
        </div>

        <aside className="reveal" data-reveal="right">
          <div className="card space-y-4 p-6 lg:sticky lg:top-24">
            <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} className="text-sm" />
            {b.lodgingFromCop && (
              <a href="#hospedaje" className="block rounded-xl bg-naranja-50 p-3 text-center ring-1 ring-naranja-200 transition hover:bg-naranja-100">
                <span className="block text-xs text-pizarra">Habitaciones desde</span>
                <span className="text-xl font-bold text-selva-900">{formatCOP(b.lodgingFromCop)}</span>
                <span className="text-xs text-pizarra"> / noche</span>
                <span className="mt-1 block text-sm font-semibold text-naranja-700">Ver disponibilidad y reservar</span>
              </a>
            )}
            <a href={`tel:${tel}`} className="btn-primary w-full"><Phone className="h-4 w-4" aria-hidden />Llamar {formatPhone(b.phone)}</a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn w-full bg-selva-100 text-selva-900 hover:bg-selva-50">
                <MessageCircle className="h-4 w-4" aria-hidden />Escribir por WhatsApp
              </a>
            )}
            <EscribirNegocio businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}`} responseMinutes={b.responseMinutes} responseRate={b.responseRate} />
            <dl className="space-y-3 border-t border-selva-900/10 pt-4 text-sm">
              <div className="flex gap-2">
                <dt><MapPin className="h-4 w-4 text-naranja-600" aria-label="Dirección" /></dt>
                <dd>{direccion}<br /><span className="mt-1 flex flex-wrap gap-x-3"><a href={mapa} target="_blank" rel="noopener noreferrer" className="text-naranja-700 underline">Ver en el mapa</a><a href={comoLlegar} target="_blank" rel="noopener noreferrer" className="text-naranja-700 underline">Cómo llegar</a></span></dd>
              </div>
              {b.openingHours && (
                <div className="flex gap-2"><dt><Clock className="h-4 w-4 text-naranja-600" aria-label="Horario" /></dt><dd>{b.openingHours}{b.weeklyHours?.length ? <a href="#horario-titulo" className="ml-1 text-naranja-700 underline">Ver por día</a> : null}</dd></div>
              )}
              {b.rntNumber && (
                <div className="flex gap-2" data-testid="rnt-negocio"><dt><ShieldCheck className="h-4 w-4 text-naranja-600" aria-label="Registro Nacional de Turismo" /></dt><dd>RNT n.º {b.rntNumber}<span className="block text-xs text-pizarra">Registro Nacional de Turismo (Ley 2068 de 2020)</span></dd></div>
              )}
              {b.website && (
                <div className="flex gap-2"><dt><Globe className="h-4 w-4 text-naranja-600" aria-label="Sitio web" /></dt><dd><a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-naranja-700 underline">{b.website.replace(/^https:\/\//, '')}</a></dd></div>
              )}
            </dl>
          </div>
        </aside>
      </section>
      <VistosRecientes excluir={b.slug} className="container-tc pb-12" />
    </>
  );
}
