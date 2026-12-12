import { RegistroVisitas } from '@/components/negocios/RegistroVisitas';
import type { Metadata } from 'next';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { getIdioma } from '@/lib/i18n/server';
import { getTr } from '@/lib/i18n/server';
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
import { AgregarAViaje } from '@/components/viajes/AgregarAViaje';
import { CompartirNegocio } from '@/components/negocios/CompartirNegocio';
import { EscribirNegocio } from '@/components/confianza/EscribirNegocio';
import { ReportarNegocio } from '@/components/confianza/ReportarNegocio';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';
import { RegistrarVisto, VistosRecientes } from '@/components/negocios/VistosRecientes';
import { MapaNegocios } from '@/components/negocios/MapaNegocios';
import { ChipEnLinea, Cobertura, SelloDominio } from '@/components/negocios/EnLinea';
import { ResenaForm } from '@/components/negocios/ResenaForm';
import { Resenas } from '@/components/negocios/Resenas';
import { ResumenCalificacion } from '@/components/negocios/Estrellas';
import { FOTOS, fotoNegocio, fotoUrl } from '@/lib/fotos';
import { destinoEditorial } from '@/lib/destinos';
import type { MediaItem } from '@/lib/types';
import { formatCOP, formatPhone } from '@/lib/format';
import { abs, migasJsonLd } from '@/lib/seo';
import { GaleriaFotos } from '@/components/negocios/GaleriaFotos';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { JsonLd } from '@/components/seo/JsonLd';
import { LogoNegocio } from '@/components/negocios/LogoNegocio';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { moduloActivo } from '@/lib/modulos';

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
  const tr = await getTr();
  const idioma = await getIdioma();
  const categoria = nombreCategoria(b.category, idioma);
  const [user, resenas, hospedaje] = await Promise.all([
    getSession(),
    apiGetOrNull<BusinessReviewPage>(`/businesses/${encodeURIComponent(b.slug)}/reviews?pageSize=20`, { auth: false }),
    b.category.supportsLodging && moduloActivo('hospedaje')
      ? apiGetOrNull<{ rooms: LodgingRoomPublic[]; cancellation: LodgingCancellation }>(`/businesses/${encodeURIComponent(b.slug)}/rooms`, { auth: false, revalidate: 60 })
      : Promise.resolve(null),
  ]);
  const foto = fotoNegocio(b.category.slug);
  // Galería: las fotos propias primero; si el negocio aún no sube, fotos de referencia de su
  // categoría y de su municipio para que la ficha no quede vacía.
  const referencia = [foto, ...destinoEditorial(b.destination.slug).fotos, FOTOS.pueblo, FOTOS.palmas]
    .filter((f, i, arr) => arr.findIndex((x) => x.id === f.id) === i)
    .map((f): MediaItem => ({ id: f.id, url: fotoUrl(f, 1600), alt: f.alt, credit: `Foto de referencia: ${f.autor} (Unsplash)` }));
  const galeria = b.photos.length >= 5 ? b.photos : [...b.photos, ...referencia].slice(0, Math.max(5, b.photos.length));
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
            '@type': b.isOnline ? 'OnlineStore' : (TIPO_SCHEMA[b.category.slug] ?? 'LocalBusiness'),
            name: b.name,
            description: b.description,
            url: abs(`/negocios/${b.slug}`),
            image: b.photos.length ? b.photos.map((f) => (f.url.startsWith('http') ? f.url : abs(f.url))) : imagenUrl,
            telephone: tel,
            address: {
              '@type': 'PostalAddress',
              ...(b.isOnline && !b.isHybrid ? {} : { streetAddress: b.address }),
              addressLocality: b.destination.name,
              addressRegion: b.destination.department,
              addressCountry: 'CO',
            },
            ...(b.website ? { sameAs: [b.website] } : {}),
            ...(b.isOnline && b.onlineCoverage === 'NACIONAL' ? { areaServed: { '@type': 'Country', name: 'Colombia' } } : {}),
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
      {/* Cabecera sobria y galería protagonista (estilo portales de viaje). */}
      <section className="container-tc pt-8 pb-6">
        <nav aria-label={tr("Migas de pan", "Breadcrumb")} className="flex flex-wrap items-center gap-1 text-sm text-pizarra">
          <Link href={`/destinos/${b.destination.slug}`} className="hover:text-naranja-700 hover:underline">{b.destination.name}</Link>
          <ChevronRight className="h-4 w-4" aria-hidden />
          <Link href={`/directorio/${b.destination.slug}/${b.category.slug}`} className="hover:text-naranja-700 hover:underline">{tr(`${categoria} en ${b.destination.name}`, `${categoria} in ${b.destination.name}`)}</Link>
        </nav>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-naranja-50 px-3 py-1 text-xs font-semibold text-selva-900">
                <BusinessIcon icon={b.category.icon} className="h-4 w-4 text-naranja-600" />{categoria}
              </span>
              {b.verified && <SelloVerificado className="px-3 py-1" />}
              {b.isOnline && <ChipEnLinea />}
              {b.isHybrid && <span className="rounded-full bg-selva-50 px-3 py-1 text-xs font-semibold text-selva-900 ring-1 ring-selva-900/10" data-testid="chip-hibrido">{tr('Local físico y tienda en línea', 'Physical shop and online store')}</span>}
              {b.isOnline && b.domainVerified && <SelloDominio className="px-3 py-1" />}
              {b.plan.isFeatured && <span className="rounded-full bg-naranja-500 px-3 py-1 text-xs font-semibold text-tinta">{tr("Destacado", "Featured")}</span>}
              {b.isDemo && <DemoBadge />}
            </div>
            <div className="mt-2 flex items-center gap-4">
              {b.logoUrl && <LogoNegocio url={b.logoUrl} nombre={b.name} size={72} />}
              <h1 className="text-3xl font-bold text-selva-900 sm:text-4xl">{b.name}</h1>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pizarra">
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-naranja-600" aria-hidden />{b.neighborhood ? `${b.neighborhood}, ` : ''}{b.destination.name}, {b.destination.department}</span>
              <ResumenCalificacion rating={b.rating} />
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FavoritoNegocio businessId={b.id} nombre={b.name} conTexto municipio={{ slug: b.destination.slug, name: b.destination.name }} slug={b.slug} />
            <CompartirNegocio nombre={b.name} />
            <AgregarAViaje kind="BUSINESS" slug={b.slug} municipio={b.destination.slug} nombreMunicipio={b.destination.name} />
          </div>
        </div>
        <GaleriaFotos fotos={galeria} titulo={b.name} className="mt-6" grande />
        {!b.photos.length && <p className="mt-2 text-xs text-pizarra">{tr("Fotos de referencia de la categoría y del municipio: el negocio aún no sube las suyas. Créditos en /creditos.", "Reference photos of the category and the town: the business hasn’t uploaded its own yet. Credits at /creditos.")}</p>}
      </section>

      <section className="container-tc grid gap-10 overflow-x-clip pb-12 lg:grid-cols-[1fr_360px]">
        <div className="reveal divide-y divide-selva-900/10 [&>*]:py-8 [&>*:first-child]:pt-2">
          <div>
          <h2 className="text-xl font-semibold text-selva-900">{tr("Sobre el negocio", "About the business")}</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-tinta/90">{b.description}</p>
          {b.category.adultsOnly && (
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-coral-600/5 p-4 text-sm text-coral-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {tr("Venta exclusiva para mayores de 18 años. El consumo de alcohol en exceso es perjudicial para la salud (Ley 124 de 1994).", "Sales to adults 18 and over only. Excessive alcohol consumption is harmful to your health (Colombian Law 124 of 1994).")}
            </p>
          )}
          </div>
          {b.category.supportsLodging && !b.lodgingEnabled && moduloActivo('hospedaje') && (
            <p className="mt-8 rounded-xl bg-miel-100 p-4 text-sm text-tinta" data-testid="rnt-pendiente">
              {tr("Las reservas en línea de este hospedaje se habilitan cuando verifiquemos su Registro Nacional de Turismo (RNT), como exige la Ley 2068 de 2020. Mientras tanto, contáctalo directamente.", "Online bookings for this lodging open once we verify its National Tourism Registry (RNT), as required by Colombian Law 2068 of 2020. Meanwhile, contact it directly.")}
            </p>
          )}
          {hospedaje && hospedaje.rooms.length > 0 && (
            <ReservaHospedaje slug={b.slug} nombre={b.name} loggedIn={!!user} rooms={hospedaje.rooms} cancelacion={hospedaje.cancellation} conPaypal={moduloActivo('paypal')} />
          )}

          {b.weeklyHours?.length ? (
            <section aria-labelledby="horario-titulo">
              <h2 id="horario-titulo" className="text-xl font-semibold text-selva-900">{tr("Horario de atención", "Opening hours")}</h2>
              <p className="mt-1 text-xs text-pizarra">{tr("Hora de Colombia. Festivos: confirma con el negocio.", "Colombia time. On public holidays, check with the business.")}</p>
              <div className="mt-3 max-w-md"><HoursWeek hours={b.weeklyHours} /></div>
            </section>
          ) : null}

          {b.location && (
            <section aria-labelledby="ubicacion-titulo">
              <h2 id="ubicacion-titulo" className="text-xl font-semibold text-selva-900">{tr("Ubicación", "Location")}</h2>
              <MapaNegocios
                municipio={b.destination.slug}
                className="mt-3"
                alto="h-72"
                titulo={tr(`Ubicación de ${b.name}`, `Location of ${b.name}`)}
                pins={[{ slug: b.slug, name: b.name, lat: b.location.lat, lng: b.location.lng, address: b.address, rating: b.rating, category: b.category }]}
              />
            </section>
          )}

          <section aria-labelledby="resenas-titulo" id="resenas">
            <h2 id="resenas-titulo" className="text-xl font-semibold text-selva-900">{tr("Reseñas de visitantes", "Visitor reviews")}</h2>
            <div className="mt-4 space-y-6">
              {resenas && <Resenas data={resenas} rating={b.rating} />}
              <ResenaForm businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}#resenas`} />
            </div>
          </section>

          <div>
          <p className="text-xs text-pizarra">
            {tr("La información la publica el propio negocio y TravelCol.online la revisa antes de mostrarla. Confirma precios, horarios y disponibilidad directamente con el comercio.", "The business publishes this information and TravelCol.online reviews it before showing it. Confirm prices, hours and availability directly with the business.")}
            {b.verified ? tr(' El sello «Verificado» indica que revisamos sus documentos legales (RUT, Cámara de Comercio o RNT).', ' The “Verified” badge means we reviewed its legal documents (tax ID, Chamber of Commerce or RNT).') : ''}
          </p>
          <div className="mt-3"><ReportarNegocio businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}`} /></div>
          </div>
        </div>

        <RegistroVisitas slug={b.slug} />
        <aside className="reveal" data-reveal="right">
          <div className="card space-y-4 p-6 lg:sticky lg:top-24">
            {b.isOnline && b.website ? (
              <>
                <a href={b.website} target="_blank" rel="noopener sponsored" className="btn-miel w-full" data-testid="visitar-tienda" data-track="website">
                  <Globe className="h-4 w-4" aria-hidden />{tr('Visitar ', 'Visit ')}{b.domain ?? tr('la tienda en línea', 'the online store')}
                </a>
                <p className="-mt-2 text-center text-xs text-pizarra">
                  {b.domainVerified ? tr('Dominio verificado: el negocio demostró que este sitio es suyo.', 'Verified domain: the business proved this site is theirs.') : tr('Dominio aún sin verificar.', 'Domain not verified yet.')} {tr('Las compras en su sitio son con el negocio.', 'Purchases on its site are made with the business.')}
                </p>
                <Cobertura value={b.onlineCoverage} className="text-sm" />
                {b.isHybrid && <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} className="text-sm" />}
              </>
            ) : (
              <OpenNowBadge hours={b.weeklyHours} fallback={b.openingHours} className="text-sm" />
            )}
            {b.lodgingFromCop && moduloActivo('hospedaje') && (
              <a href="#hospedaje" className="block rounded-xl bg-naranja-50 p-3 text-center ring-1 ring-naranja-200 transition hover:bg-naranja-100">
                <span className="block text-xs text-pizarra">{tr("Habitaciones desde", "Rooms from")}</span>
                <span className="text-xl font-bold text-selva-900">{formatCOP(b.lodgingFromCop)}</span>
                <span className="text-xs text-pizarra">{tr(" / noche", " / night")}</span>
                <span className="mt-1 block text-sm font-semibold text-naranja-700">{tr("Ver disponibilidad y reservar", "Check availability and book")}</span>
              </a>
            )}
            <a href={`tel:${tel}`} className="btn-primary w-full" data-track="call"><Phone className="h-4 w-4" aria-hidden />{tr('Llamar ', 'Call ')}{formatPhone(b.phone)}</a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn w-full bg-selva-100 text-selva-900 hover:bg-selva-50" data-track="whatsapp">
                <MessageCircle className="h-4 w-4" aria-hidden />{tr('Escribir por WhatsApp', 'Message on WhatsApp')}
              </a>
            )}
            <EscribirNegocio businessId={b.id} nombre={b.name} loggedIn={!!user} next={`/negocios/${b.slug}`} responseMinutes={b.responseMinutes} responseRate={b.responseRate} />
            <dl className="space-y-3 border-t border-selva-900/10 pt-4 text-sm">
              {b.isOnline && !b.isHybrid ? (
                <div className="flex gap-2">
                  <dt><MapPin className="h-4 w-4 text-naranja-600" aria-label={tr("Origen", "Based in")} /></dt>
                  <dd>{tr('Negocio en línea con origen en ', 'Online business based in ')}{b.destination.name}, {b.destination.department}</dd>
                </div>
              ) : (
                <div className="flex gap-2">
                  <dt><MapPin className="h-4 w-4 text-naranja-600" aria-label={tr("Dirección", "Address")} /></dt>
                  <dd>{direccion}<br /><span className="mt-1 flex flex-wrap gap-x-3"><a href={mapa} target="_blank" rel="noopener noreferrer" className="text-naranja-700 underline">{tr("Ver en el mapa", "View on map")}</a><a href={comoLlegar} target="_blank" rel="noopener noreferrer" className="text-naranja-700 underline" data-track="directions">{tr("Cómo llegar", "Directions")}</a></span></dd>
                </div>
              )}
              {b.openingHours && (
                <div className="flex gap-2"><dt><Clock className="h-4 w-4 text-naranja-600" aria-label={tr("Horario", "Hours")} /></dt><dd>{b.openingHours}{b.weeklyHours?.length ? <a href="#horario-titulo" className="ml-1 text-naranja-700 underline">{tr("Ver por día", "See by day")}</a> : null}</dd></div>
              )}
              {b.rntNumber && (
                <div className="flex gap-2" data-testid="rnt-negocio"><dt><ShieldCheck className="h-4 w-4 text-naranja-600" aria-label={tr("Registro Nacional de Turismo", "National Tourism Registry")} /></dt><dd>{tr('RNT n.º ', 'RNT no. ')}{b.rntNumber}<span className="block text-xs text-pizarra">{tr('Registro Nacional de Turismo (Ley 2068 de 2020)', 'National Tourism Registry (Law 2068 of 2020)')}{b.rntVerified ? tr(' · verificado por TravelCol', ' · verified by TravelCol') : ''}</span></dd></div>
              )}
              {b.website && !b.isOnline && (
                <div className="flex gap-2"><dt><Globe className="h-4 w-4 text-naranja-600" aria-label={tr("Sitio web", "Website")} /></dt><dd><a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-naranja-700 underline" data-track="website">{b.website.replace(/^https:\/\//, '')}</a></dd></div>
              )}
            </dl>
          </div>
        </aside>
      </section>
      <VistosRecientes excluir={b.slug} className="container-tc pb-12" />
    </>
  );
}
