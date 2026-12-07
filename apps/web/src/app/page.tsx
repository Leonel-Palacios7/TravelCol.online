import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarCheck, CreditCard, HeartHandshake, Map, MapPin, ShieldCheck, Sparkles, Store, Undo2 } from 'lucide-react';
import type { ServiceCardDto } from '@travelcol/contracts';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SearchBar } from '@/components/catalog/SearchBar';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { CategoryIcon } from '@/components/catalog/CategoryIcon';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { TornEdge } from '@/components/ui/TornEdge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Foto } from '@/components/ui/Foto';
import { apiGet } from '@/lib/api-server';
import { FOTOS, fotoCategoria, fotoNegocio } from '@/lib/fotos';
import { formatCOP } from '@/lib/format';
import type { BusinessCategoryRow, CategoryRow, DestinationRow, PlanRow } from '@/lib/types';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'TravelCol.online · Experiencias auténticas y comercio local' },
  description:
    'Descubre cascadas, trapiches, fincas y caminos reales con anfitriones locales verificados. Reserva en minutos, paga seguro y encuentra hoteles, restaurantes y el comercio de cada destino.',
  alternates: { canonical: '/' },
};

type CSS = React.CSSProperties;
const i = (n: number) => ({ '--i': n }) as CSS;

async function loadHome() {
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);
  const [destinations, categories, featured, businessCats, plans] = await Promise.all([
    safe(apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }), null),
    safe(apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }), null),
    safe(apiGet<ServiceCardDto[]>('/services/featured', { auth: false, revalidate: 60 }), null),
    safe(apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }), [] as BusinessCategoryRow[]),
    safe(apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }), [] as PlanRow[]),
  ]);
  return {
    destinations: destinations ?? [], categories: categories ?? [], featured: featured ?? [], businessCats, plans,
    error: destinations === null || categories === null || featured === null,
  };
}

const STEPS = [
  { n: 1, icon: Map, title: 'Elige tu plan', text: 'Filtra por destino, tipo de experiencia, fecha y número de viajeros. Ves el precio final desde el primer momento.' },
  { n: 2, icon: CreditCard, title: 'Reserva y paga seguro', text: 'Apartamos tu cupo mientras pagas con Wompi: tarjeta, PSE, Nequi y más. Nunca guardamos los datos de tu tarjeta.' },
  { n: 3, icon: CalendarCheck, title: 'Vive el viaje', text: 'Recibes la confirmación apenas se verifica el pago y tu anfitrión local te espera con todo listo.' },
];

const TRUST = [
  { icon: BadgeCheck, title: 'Anfitriones verificados', text: 'Revisamos documentos como el Registro Nacional de Turismo antes de publicar cada experiencia.' },
  { icon: ShieldCheck, title: 'Pagos protegidos', text: 'Confirmamos cada pago directamente con Wompi y cada movimiento queda registrado.' },
  { icon: Undo2, title: 'Cancelación clara', text: 'Conoces la política de cancelación de cada plan antes de pagar, en lenguaje sencillo.' },
  { icon: HeartHandshake, title: 'Turismo que deja huella', text: 'Cada reserva y cada compra en el comercio local fortalece la economía del destino.' },
];

const VILLETA = ['Cascadas y quebradas de agua cristalina', 'Trapiches paneleros tradicionales', 'Fincas de recreo con piscina', 'Historia del Camino Real'];

export default async function HomePage() {
  const { destinations, categories, featured, businessCats, plans, error } = await loadHome();
  const villeta = destinations.find((d) => d.slug === 'villeta');
  const cheapest = plans.length ? Math.min(...plans.map((p) => p.priceCop)) : null;

  return (
    <>
      <Header overlay />
      <main id="contenido">
        <section className="relative isolate flex min-h-[92svh] items-center overflow-hidden pt-28 pb-36 sm:min-h-[88svh] lg:pb-44">
          <Foto foto={FOTOS.heroe} sizes="100vw" preload className="absolute inset-0 -z-20" imgClassName="animate-ken-burns" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ciruela-950/90 via-ciruela-950/65 to-ciruela-950/20" />
          <div className="container-tc">
            <div className="max-w-2xl text-white">
              <p className="entrada script text-4xl text-naranja-300 sm:text-5xl" style={i(0)}>Descubre</p>
              <h1 className="entrada mt-1 text-[2.6rem] leading-[1.04] font-bold sm:text-6xl lg:text-7xl" style={i(1)}>
                destinos que <span className="texto-atardecer">se viven</span> de cerca
              </h1>
              <p className="entrada mt-5 max-w-xl text-base text-white/85 sm:text-lg" style={i(2)}>
                Cascadas, trapiches, fincas y caminos reales con anfitriones locales verificados. Reserva en minutos, paga seguro y encuentra todo el comercio del destino en un solo lugar.
              </p>
              <div className="entrada mt-8 flex flex-wrap gap-3" style={i(3)}>
                <Link href="/experiencias" className="btn-primary px-6 py-3 text-base">Explorar experiencias <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                <Link href="/negocios" className="btn border border-white/40 px-6 py-3 text-base text-white backdrop-blur-sm hover:bg-white/10">
                  <Store className="h-4 w-4" aria-hidden /> Comercio local
                </Link>
              </div>
              <ul className="entrada mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80" style={i(4)}>
                <li className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-naranja-300" aria-hidden />Pago seguro con Wompi</li>
                <li className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-naranja-300" aria-hidden />Anfitriones verificados</li>
                <li className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-naranja-300" aria-hidden />Destino piloto: Villeta</li>
              </ul>
            </div>
          </div>
          <a href={FOTOS.heroe.url} target="_blank" rel="noopener noreferrer nofollow" className="absolute right-4 bottom-24 hidden text-[10px] text-white/55 hover:text-white sm:block lg:bottom-32">
            Foto: {FOTOS.heroe.autor} · {FOTOS.heroe.fuente}
          </a>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        <div className="container-tc relative z-10 -mt-24 lg:-mt-28">
          <div className="entrada" style={i(5)}><SearchBar destinations={destinations} categories={categories} /></div>
          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2 text-sm text-alerta">
              No pudimos cargar todo el catálogo en este momento. Inténtalo de nuevo en unos minutos.
            </p>
          )}
        </div>

        <section className="container-tc py-20 text-center sm:py-24" aria-labelledby="pasos">
          <p className="eyebrow" data-revelar>Fácil y transparente</p>
          <h2 id="pasos" className="text-3xl font-bold text-ciruela-900 sm:text-4xl" data-revelar>Tu escapada lista en <span className="text-menta-600">3 pasos</span></h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, n) => (
              <div key={s.n} className="card-interactiva relative p-6 text-left" data-revelar style={i(n)}>
                <div className="flex items-start justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-ciruela-800 text-xl font-bold text-white">{s.n}</span>
                  <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-naranja-400 bg-naranja-100"><s.icon className="h-6 w-6 text-ciruela-800" aria-hidden /></span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-ciruela-900">{s.title}</h3>
                <p className="mt-2 text-sm text-pizarra">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="relative bg-arena/60 py-20 sm:py-24" aria-labelledby="categorias">
          <TornEdge position="top" color="#fef3ea" />
          <div className="container-tc">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end" data-revelar>
              <div>
                <p className="eyebrow">Planea tu viaje</p>
                <h2 id="categorias" className="max-w-md text-3xl font-bold text-ciruela-900 sm:text-4xl">¿Cómo quieres vivir tu próximo viaje?</h2>
              </div>
              <Link href="/experiencias" className="btn-ghost self-start sm:self-auto">Ver todas las experiencias</Link>
            </div>
            <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((c, n) => (
                <li key={c.slug} data-revelar="zoom" style={i(n)}>
                  <Link href={`/experiencias?category=${c.slug}`} className="group flex flex-col items-center text-center">
                    <span className="relative block w-full">
                      <Foto foto={fotoCategoria(c.slug)} alt="" sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw"
                        className="aspect-[3/4] w-full rounded-[999px] border-4 border-white shadow-tarjeta"
                        imgClassName="transition-transform duration-700 ease-(--ease-salida) group-hover:scale-110" />
                      <span className="absolute -bottom-6 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-white shadow-tarjeta transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-12">
                        <CategoryIcon icon={c.icon} className="h-5 w-5 text-menta-600" />
                      </span>
                    </span>
                    <span className="mt-9 font-semibold text-ciruela-900 transition-colors group-hover:text-menta-600">{c.name}</span>
                    <span className="text-xs text-pizarra">{c._count.services} {c._count.services === 1 ? 'experiencia' : 'experiencias'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container-tc py-20 sm:py-24" aria-labelledby="destacadas">
          <div data-revelar>
            <p className="eyebrow">Hazlo memorable</p>
            <h2 id="destacadas" className="text-3xl font-bold text-ciruela-900 sm:text-4xl">Experiencias listas para reservar</h2>
          </div>
          {featured.some((s) => s.isDemo) && (
            <p className="mt-2 max-w-2xl text-sm text-pizarra">Las experiencias marcadas como <strong>DEMO</strong> son datos de demostración: no corresponden a proveedores reales y sus precios son ilustrativos.</p>
          )}
          {featured.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((s, n) => (<div key={s.id} data-revelar style={i(n % 3)}><ServiceCard service={s} /></div>))}
            </div>
          ) : (
            <div className="mt-8"><EmptyState title="Muy pronto verás experiencias aquí">Estamos verificando a los primeros anfitriones del programa piloto.</EmptyState></div>
          )}
        </section>

        <section className="relative bg-ciruela-900 py-20 text-white sm:py-24" aria-labelledby="villeta">
          <TornEdge position="top" color="#2d2236" />
          <div className="container-tc grid items-center gap-12 lg:grid-cols-2">
            <div className="relative grid grid-cols-2 gap-4" data-revelar="izquierda">
              <Foto foto={FOTOS.cascada} sizes="(min-width: 1024px) 24vw, 46vw" className="row-span-2 h-full min-h-72 rounded-[2rem]" credito />
              <Foto foto={FOTOS.pueblo} sizes="(min-width: 1024px) 24vw, 46vw" className="aspect-square w-full rounded-full border-4 border-naranja-400" />
              <Foto foto={FOTOS.trapiche} sizes="(min-width: 1024px) 24vw, 46vw" className="aspect-square w-full rounded-[2rem]" />
            </div>
            <div data-revelar="derecha">
              <p className="script text-3xl text-naranja-300">Destino piloto</p>
              <h2 id="villeta" className="text-3xl font-bold sm:text-4xl">Villeta, la capital panelera de Cundinamarca</h2>
              <p className="mt-4 text-white/80">
                {villeta?.summary ?? 'Clima cálido, cascadas, trapiches y senderos rurales a unas dos horas de Bogotá.'} Aquí empezamos a construir, de la mano de anfitriones y comerciantes locales, una forma confiable de viajar y comprar en el destino.
              </p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {VILLETA.map((t) => (<li key={t} className="flex items-center gap-2 text-sm"><span className="h-2 w-2 shrink-0 rounded-full bg-naranja-400" aria-hidden />{t}</li>))}
              </ul>
              <Link href="/destinos/villeta" className="btn-primary mt-8 px-6 py-3">Descubrir Villeta <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </div>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        <section className="container-tc py-20 sm:py-24" aria-labelledby="comercio">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div data-revelar>
              <p className="eyebrow">Todo lo que necesitas en el destino</p>
              <h2 id="comercio" className="text-3xl font-bold text-ciruela-900 sm:text-4xl">El comercio local, <span className="text-menta-600">a un clic</span></h2>
              <p className="mt-4 text-pizarra">Hoteles para descansar, restaurantes con la sazón de la región, droguerías, panaderías, tiendas de barrio, supermercados y mucho más: negocios reales del destino, con horario, dirección y contacto directo.</p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end" data-revelar>
              <Link href="/negocios" className="btn-primary px-6 py-3">Explorar el directorio <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              <Link href="/para-negocios" className="btn-ghost px-6 py-3">Publicar mi negocio</Link>
            </div>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {businessCats.slice(0, 10).map((c, n) => (
              <li key={c.slug} data-revelar="zoom" style={i(n % 5)}>
                <Link href={`/negocios?category=${c.slug}`} className="group relative block overflow-hidden rounded-2xl shadow-tarjeta">
                  <Foto foto={fotoNegocio(c.slug)} alt="" sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 46vw" className="aspect-[4/5] w-full" imgClassName="transition-transform duration-700 ease-(--ease-salida) group-hover:scale-110" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ciruela-950/85 via-ciruela-950/25 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <span className="mb-2 grid h-9 w-9 place-items-center rounded-full bg-white/15 backdrop-blur-sm transition-colors group-hover:bg-naranja-400 group-hover:text-ciruela-950"><BusinessIcon icon={c.icon} className="h-4 w-4" /></span>
                    <span className="block leading-tight font-semibold">{c.name}</span>
                    <span className="text-xs text-white/75">{c._count.businesses} {c._count.businesses === 1 ? 'negocio' : 'negocios'}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative mt-14 overflow-hidden rounded-3xl bg-naranja-400 px-6 py-8 sm:px-10" data-revelar>
            <div className="relative flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
              <p className="text-ciruela-950">
                <span className="script block text-3xl">¿Tienes un negocio?</span>
                <span className="block text-xl font-bold sm:text-2xl">Llega a turistas y vecinos {cheapest ? <>desde {formatCOP(cheapest)} al mes</> : 'con una cuota mensual'}.</span>
                <span className="mt-1 block text-sm text-ciruela-900/80">Tiendas, droguerías, hoteles, licoreras, panaderías, supermercados… cualquier comercio puede publicarse.</span>
              </p>
              <Link href="/para-negocios" className="btn-primary shrink-0 px-6 py-3"><Sparkles className="h-4 w-4" aria-hidden /> Ver planes</Link>
            </div>
          </div>
        </section>

        <section className="relative bg-arena/60 py-20 sm:py-24" aria-labelledby="confianza">
          <TornEdge position="top" color="#fef3ea" />
          <div className="container-tc grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div data-revelar>
              <p className="eyebrow">¿Por qué TravelCol?</p>
              <h2 id="confianza" className="text-3xl font-bold text-ciruela-900 sm:text-4xl">Viajes inolvidables, con reglas claras</h2>
              <p className="mt-4 text-pizarra">Somos una plataforma nueva y lo decimos con transparencia: preferimos pocas experiencias verificadas a un catálogo lleno de promesas.</p>
              <Foto foto={FOTOS.senderismo} sizes="(min-width: 1024px) 40vw, 100vw" className="mt-8 hidden aspect-[16/9] rounded-3xl shadow-suave lg:block" credito />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {TRUST.map((t, n) => (
                <div key={t.title} className="card-interactiva flex gap-4 p-5" data-revelar style={i(n)}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-menta-100"><t.icon className="h-6 w-6 text-menta-600" aria-hidden /></span>
                  <div><h3 className="font-semibold text-ciruela-900">{t.title}</h3><p className="mt-1 text-sm text-pizarra">{t.text}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container-tc pt-20">
          <div className="relative isolate overflow-hidden rounded-3xl px-6 py-12 text-white sm:px-12" data-revelar="zoom">
            <Foto foto={FOTOS.finca} alt="" sizes="(min-width: 1280px) 1200px, 100vw" className="absolute inset-0 -z-20" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ciruela-950/90 to-ciruela-900/60" />
            <div className="franja-atardecer absolute inset-x-0 top-0 h-1.5" aria-hidden />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="script text-3xl text-naranja-300">¡Hola, viajero!</p>
                <p className="max-w-xl text-2xl font-bold sm:text-3xl">¿Tienes preguntas o quieres proponer una experiencia?</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/preguntas-frecuentes" className="btn border border-white/40 text-white hover:bg-white/10">Preguntas frecuentes</Link>
                <Link href="/contacto" className="btn-primary">Escríbenos</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
