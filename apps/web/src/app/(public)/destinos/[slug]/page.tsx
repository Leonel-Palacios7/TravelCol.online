import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, Clock, MapPin, Sparkles, Sun } from 'lucide-react';
import type { Paginated, ServiceCardDto } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { MapaNegocios } from '@/components/negocios/MapaNegocios';
import { MapaSitios } from '@/components/destinos/MapaSitios';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import type { BusinessCategoryRow, BusinessPublic, Paged, BusinessPin } from '@/lib/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { TornEdge } from '@/components/ui/TornEdge';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { destinoEditorial, TIPOS_SITIO } from '@/lib/destinos';
import { historiaDe } from '@/lib/historia';
import { fiestaActiva } from '@/lib/fiesta';
import { Banderines } from '@/components/fiesta/Banderines';
import { fotoUrl } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';

interface Destination { slug: string; name: string; department: string; summary: string; description: string; isPilot: boolean }
type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<{ fiesta?: string }> };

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

export default async function DestinationPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) notFound();
  const ed = destinoEditorial(d.slug);
  const historia = historiaDe(d.slug);
  const fiesta = fiestaActiva({ ambito: d.slug, demo: (await searchParams)?.fiesta === 'demo' });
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
            containedInPlace: { '@type': 'AdministrativeArea', name: `${d.department}, Colombia` },
            includesAttraction: ed.sitios.map((x) => ({ '@type': 'TouristAttraction', name: x.nombre, description: x.descripcion })),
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
          <nav aria-label="Ruta de navegación" className="animate-subir mb-3 text-sm text-white/80">
            <Link href="/destinos" className="hover:underline">Destinos</Link> / <span className="text-white">{d.name}</span>
          </nav>
          <p className="animate-subir script text-4xl text-naranja-200" style={{ '--delay': '100ms' } as React.CSSProperties}>
            {d.isPilot ? 'Destino TravelCol' : 'Destino'}
          </p>
          <h1 className="animate-subir text-4xl font-bold sm:text-6xl" style={{ '--delay': '200ms' } as React.CSSProperties}>
            {d.name}, {d.department}
          </h1>
          <p className="animate-subir mt-3 flex flex-wrap gap-4 text-sm font-medium text-white/90" style={{ '--delay': '300ms' } as React.CSSProperties}>
            {ed.clima && <span className="inline-flex items-center gap-1"><Sun className="h-4 w-4" aria-hidden />Clima {ed.clima.toLowerCase()}</span>}
            {ed.desdeBogota && <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden />{ed.desdeBogota}</span>}
          </p>
        </div>
        <TornEdge position="bottom" color="#fffaf5" />
      </section>

      <section className="container-tc grid gap-10 overflow-x-clip py-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="reveal" data-reveal="left">
          <p className="eyebrow">Conoce {d.name}</p>
          <h2 className="text-2xl font-bold text-selva-900 sm:text-3xl">{d.summary}</h2>
          <p className="mt-4 whitespace-pre-line text-pizarra">{d.description}</p>
          {ed.imperdibles.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold text-selva-900">Imperdibles</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {ed.imperdibles.map((t) => (
                  <li key={t} className="flex items-center gap-2 text-sm text-tinta">
                    <MapPin className="h-4 w-4 shrink-0 text-naranja-600" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6 rounded-2xl bg-miel-100 p-5 text-sm text-tinta">
            <p className="font-semibold">Consejos de viaje</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Lleva protector solar, repelente e hidratación.</li>
              <li>Usa calzado antideslizante para senderos, quebradas y cascadas.</li>
              <li>Las condiciones de cada experiencia aparecen en su ficha antes de pagar.</li>
            </ul>
          </div>
          {historia && (
            <Link href={`/destinos/${d.slug}/historia`} className="group mt-4 flex items-start gap-4 rounded-2xl bg-anil-100 p-5 ring-1 ring-anil-500/20 transition hover:-translate-y-0.5 hover:shadow-suave" data-testid="enlace-historia">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-anil-700"><BookOpen className="h-5 w-5" aria-hidden /></span>
              <span>
                <span className="block font-semibold text-selva-900">Historia de {d.name}: desde {historia.fundacion.slice(-4)}</span>
                <span className="mt-1 flex items-start gap-1.5 text-sm text-pizarra"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-naranja-600" aria-hidden />{historia.curiosos[0]}</span>
                <span className="mt-2 inline-block text-sm font-semibold text-anil-700 group-hover:underline">Ver historia, línea del tiempo y datos curiosos →</span>
              </span>
            </Link>
          )}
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
            <p className="eyebrow">Qué visitar</p>
            <h2 id="sitios-municipio" className="text-2xl font-bold text-selva-900 sm:text-3xl">Sitios turísticos de {d.name}</h2>
            <p className="mt-1 text-pizarra">{ed.sitios.length} lugares para armar tu plan, de la cascada al parque principal. Míralos en el mapa y activa tu ubicación para saber qué tienes más cerca.</p>
          </div>
          <div className={fiesta ? 'relative mt-12' : 'relative'}>
            {fiesta && <Banderines titulo={fiesta.titulo} />}
            <MapaSitios sitios={ed.sitios} centro={ed.centro} municipio={d.name} />
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="sitios-turisticos">
            {ed.sitios.map((sitio, i) => (
              <li
                key={sitio.nombre}
                className="reveal card group flex flex-col p-5 ring-1 ring-selva-900/5 transition duration-300 hover:-translate-y-1 hover:ring-naranja-500"
                style={{ '--reveal-delay': `${(i % 3) * 90}ms` } as React.CSSProperties}
              >
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-naranja-50 px-2.5 py-0.5 text-xs font-semibold text-naranja-800">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />{TIPOS_SITIO[sitio.tipo]}
                </span>
                <h3 className="mt-3 font-semibold text-selva-900">{sitio.nombre}</h3>
                <p className="mt-1 text-sm text-pizarra">{sitio.descripcion}</p>
                {sitio.dato && <p className="mt-auto pt-3 text-xs font-medium text-selva-700">{sitio.dato}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-tc pb-16" aria-labelledby="negocios-municipio">
        <div className="reveal flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Comercio local</p>
            <h2 id="negocios-municipio" className="text-2xl font-bold text-selva-900 sm:text-3xl">Negocios en {d.name}</h2>
            <p className="mt-1 text-pizarra">Con horario, dirección y WhatsApp para que llegues sin perder tiempo.</p>
          </div>
          <Link href={`/negocios?destination=${d.slug}`} className="btn-ghost shrink-0">Ver todos en {d.name}</Link>
        </div>
        {businessCategories && businessCategories.length > 0 && (
          <nav aria-label={`Tipos de negocio en ${d.name}`} className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pt-1.5 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {businessCategories.map((c) => (
              <Link key={c.slug} href={`/directorio/${d.slug}/${c.slug}`} className="chip">
                <BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" />
                {c.name}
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
            <EmptyState title={`Aún no hay negocios publicados en ${d.name}`} action={<Link href="/para-negocios" className="btn-primary">Publica tu negocio</Link>}>
              ¿Tienes una tienda, droguería, panadería u hospedaje aquí? Sé el primero en aparecer.
            </EmptyState>
          </div>
        )}
      </section>

      <section className="container-tc">
        <h2 className="reveal text-2xl font-bold text-selva-900 sm:text-3xl">Experiencias en {d.name}</h2>
        {services && services.items.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.items.map((s, i) => (
              <div key={s.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 120}ms` } as React.CSSProperties}>
                <ServiceCard service={s} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6"><EmptyState title="Aún no hay experiencias publicadas">Estamos verificando a los primeros anfitriones de {d.name}.</EmptyState></div>
        )}
      </section>
    </>
  );
}
