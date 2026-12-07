import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChevronRight, Globe, MapPin, MessageCircle, Navigation, Phone, ShieldAlert } from 'lucide-react';
import { DIAS_SEMANA, tramosDelDia, type BusinessHour } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import type { BusinessPublic } from '@/lib/types';
import { fotoNegocio, fotoUrl } from '@/lib/fotos';
import { formatPhone } from '@/lib/format';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { HoursTable, OpenBadge } from '@/components/negocios/BusinessHours';
import { ListaNegocios, SaveButton, ShareButton, TrackView } from '@/components/negocios/ShareSave';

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

const load = cache((slug: string) => apiGetOrNull<BusinessPublic>(`/businesses/${encodeURIComponent(slug)}`, { auth: false, revalidate: 60 }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await load((await params).slug);
  if (!b) return { title: 'Negocio no disponible', robots: { index: false } };
  const titulo = `${b.name} · ${b.category.name} en ${b.destination.name}`;
  const descripcion = b.description.slice(0, 155);
  const imagen = fotoUrl(fotoNegocio(b.category.slug), 1200);
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: `/negocios/${b.slug}` },
    openGraph: { title: titulo, description: descripcion, url: abs(`/negocios/${b.slug}`), images: [{ url: imagen, width: 1200, height: 800 }] },
    robots: b.isDemo ? { index: false } : undefined,
  };
}

const digitos = (t: string) => t.replace(/\D/g, '').replace(/^57/, '');
const DIAS_SCHEMA = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Horario en formato schema.org (Google lo muestra en resultados de negocio local). */
const horarioSchema = (h: BusinessHour[]) =>
  DIAS_SEMANA.flatMap((_, d) =>
    tramosDelDia(h, d).map((t) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${DIAS_SCHEMA[d]}`, opens: t.abre, closes: t.cierra === '24:00' ? '23:59' : t.cierra })),
  );

export default async function NegocioPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await load((await params).slug);
  if (!b) notFound();
  const foto = fotoNegocio(b.category.slug);
  const tel = `+57${digitos(b.phone)}`;
  const wa = b.whatsapp ? `https://wa.me/57${digitos(b.whatsapp)}?text=${encodeURIComponent(`Hola, los encontré en TravelCol.online. Quisiera información sobre ${b.name}.`)}` : null;
  const direccion = [b.address, b.neighborhood, `${b.destination.name}, ${b.destination.department}`].filter(Boolean).join(' · ');
  const consulta = encodeURIComponent(`${b.name}, ${b.address}, ${b.destination.name}, ${b.destination.department}, Colombia`);
  const mapa = `https://www.google.com/maps/search/?api=1&query=${consulta}`;
  const comoLlegar = `https://www.google.com/maps/dir/?api=1&destination=${consulta}`;
  const item = { slug: b.slug, nombre: b.name, categoria: b.category.name, municipio: b.destination.name };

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
            ...(b.website ? { sameAs: [b.website] } : {}),
            ...(b.weeklyHours?.length ? { openingHoursSpecification: horarioSchema(b.weeklyHours) } : {}),
          },
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Comercio local', ruta: '/negocios' },
            { nombre: b.category.name, ruta: `/negocios?category=${b.category.slug}` },
            { nombre: b.name, ruta: `/negocios/${b.slug}` },
          ]),
        ]}
      />
      <TrackView item={item} />
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Foto foto={foto} sizes="100vw" prioridad className="animate-acercamiento" />
          <div className="absolute inset-0 bg-gradient-to-t from-selva-950/80 via-selva-950/35 to-selva-950/10" aria-hidden />
        </div>
        <div className="entrada container-tc flex min-h-[340px] flex-col justify-end pt-20 pb-10 text-white sm:min-h-[420px]">
          <nav aria-label="Migas de pan" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-white/85">
            <Link href="/negocios" className="hover:underline">Comercio local</Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link href={`/negocios?category=${b.category.slug}`} className="hover:underline">{b.category.name}</Link>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-selva-900">
              <BusinessIcon icon={b.category.icon} className="h-4 w-4 text-naranja-600" />{b.category.name}
            </span>
            {b.plan.isFeatured && <span className="rounded-full bg-naranja-500 px-3 py-1 text-xs font-semibold text-tinta">Destacado</span>}
            {b.isDemo && <DemoBadge />}
            <OpenBadge hours={b.weeklyHours} />
          </div>
          <h1 className="mt-3 text-3xl font-bold drop-shadow sm:text-5xl">{b.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-white/90"><MapPin className="h-4 w-4" aria-hidden />{b.neighborhood ? `${b.neighborhood}, ` : ''}<Link href={`/destinos/${b.destination.slug}`} className="hover:underline">{b.destination.name}</Link>, {b.destination.department}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <ShareButton titulo={b.name} texto={`${b.name} en ${b.destination.name} · TravelCol.online`} />
            <SaveButton item={item} />
          </div>
        </div>
      </section>

      <section className="container-tc grid gap-8 overflow-x-clip py-10 lg:grid-cols-[1fr_360px]">
        <div className="reveal">
          <h2 className="text-xl font-semibold text-selva-900">Sobre el negocio</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-tinta/90">{b.description}</p>
          {b.category.adultsOnly && (
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-coral-600/5 p-4 text-sm text-coral-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Venta exclusiva para mayores de 18 años. El consumo de alcohol en exceso es perjudicial para la salud (Ley 124 de 1994).
            </p>
          )}
          <div className="mt-8 rounded-2xl border border-selva-900/10 bg-white p-6">
            <h2 className="text-xl font-semibold text-selva-900">Horario de atención</h2>
            <div className="mt-3 max-w-md"><HoursTable hours={b.weeklyHours} fallback={b.openingHours} /></div>
          </div>
          <ListaNegocios tipo="vistos" titulo="Vistos recientemente" excluir={b.slug} />
          <p className="mt-8 text-xs text-pizarra">
            La información la publica el propio negocio y TravelCol.online la revisa antes de mostrarla. Confirma precios, horarios y disponibilidad directamente con el comercio.
          </p>
        </div>

        <aside className="reveal" data-reveal="right">
          <div className="card space-y-4 p-6 lg:sticky lg:top-24">
            <a href={`tel:${tel}`} className="btn-primary w-full"><Phone className="h-4 w-4" aria-hidden />Llamar {formatPhone(b.phone)}</a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn w-full bg-selva-100 text-selva-900 hover:bg-selva-50">
                <MessageCircle className="h-4 w-4" aria-hidden />Escribir por WhatsApp
              </a>
            )}
            <dl className="space-y-3 border-t border-selva-900/10 pt-4 text-sm">
              <div className="flex gap-2">
                <dt><MapPin className="h-4 w-4 text-naranja-600" aria-label="Dirección" /></dt>
                <dd>
                  {direccion}
                  <span className="mt-1 flex flex-wrap gap-x-3">
                    <a href={mapa} target="_blank" rel="noopener noreferrer" className="text-naranja-700 underline">Ver en el mapa</a>
                    <a href={comoLlegar} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-naranja-700 underline"><Navigation className="h-3.5 w-3.5" aria-hidden />Cómo llegar</a>
                  </span>
                </dd>
              </div>
              {b.website && (
                <div className="flex gap-2"><dt><Globe className="h-4 w-4 text-naranja-600" aria-label="Sitio web" /></dt><dd><a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-naranja-700 underline">{b.website.replace(/^https:\/\//, '')}</a></dd></div>
              )}
            </dl>
          </div>
        </aside>
      </section>
    </>
  );
}
