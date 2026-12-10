import Link from 'next/link';
import { ArrowRight, BadgeCheck, Clock, CreditCard, HeartHandshake, Map, MapPin, Percent, ShieldCheck, Sun, Undo2 } from 'lucide-react';
import type { ServiceCardDto } from '@travelcol/contracts';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { HomeSearch } from '@/components/negocios/HomeSearch';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { CategoryIcon } from '@/components/catalog/CategoryIcon';
import { TornEdge } from '@/components/ui/TornEdge';
import { CieloDeFiesta } from '@/components/fiesta/ModoFiesta';
import { EmptyState } from '@/components/ui/EmptyState';
import { Foto } from '@/components/ui/Foto';
import { HeroCarousel, type Diapositiva } from '@/components/motion/HeroCarousel';
import { JsonLd } from '@/components/seo/JsonLd';
import { Inclinable } from '@/components/efectos/Inclinable';
import { Contador } from '@/components/efectos/Contador';
import { TextoRevelado } from '@/components/efectos/TextoRevelado';
import { Marquesina } from '@/components/efectos/Marquesina';
import { SERVICIOS_MUNICIPIO } from '@/lib/servicios-municipio';
import { apiGet } from '@/lib/api-server';
import { FOTOS, FOTO_CATEGORIA, fotoNegocio } from '@/lib/fotos';
import { destinoEditorial } from '@/lib/destinos';
import { abs } from '@/lib/seo';
import { getT } from '@/lib/i18n/server';
import type { BusinessCategoryRow, BusinessPublic, CategoryRow, DestinationRow, Paged } from '@/lib/types';

const HEROE: Diapositiva[] = [
  { foto: FOTOS.heroe, titulo: 'Valles y montañas de Cundinamarca' },
  { foto: FOTOS.cascada, titulo: 'Cascadas y pozos de agua fresca' },
  { foto: FOTOS.calleColonial, titulo: 'Pueblos con historia' },
  { foto: FOTOS.canaAzucar, titulo: 'Caña y trapiches paneleros' },
  { foto: FOTOS.fincaPiscina, titulo: 'Fincas con piscina para descansar' },
  { foto: FOTOS.sendero, titulo: 'Senderos entre la montaña' },
];

export const revalidate = 60;

async function loadHome() {
  // Los negocios no deben tumbar el inicio si su endpoint falla.
  const [businessCategories, businessPage, deals] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<Paged<BusinessPublic>>('/businesses?pageSize=6', { auth: false, revalidate: 60 }).catch(() => null),
    apiGet<ServiceCardDto[]>('/services/deals', { auth: false, revalidate: 60 }).catch(() => [] as ServiceCardDto[]),
  ]);
  const businesses = businessPage?.items ?? [];
  try {
    const [destinations, categories, featured] = await Promise.all([
      apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
      apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }),
      apiGet<ServiceCardDto[]>('/services/featured', { auth: false, revalidate: 60 }),
    ]);
    return { destinations, categories, featured, businessCategories, businesses, deals, error: false };
  } catch {
    return { destinations: [], categories: [], featured: [], businessCategories, businesses, deals, error: true };
  }
}

const PASOS = [
  { n: 1, icon: Map, title: 'Elige tu municipio', text: 'Villeta, Sasaima o La Vega: mira qué negocios y experiencias tiene cada uno antes de salir.' },
  { n: 2, icon: Clock, title: 'Encuentra lo que necesitas', text: 'Droguería, pan, mercado u hospedaje: revisa su horario, dirección y escríbeles por WhatsApp.' },
  { n: 3, icon: CreditCard, title: 'Reserva con pago seguro', text: 'Las experiencias se pagan con Wompi: tarjeta, PSE, Nequi o Daviplata, y la confirmación llega al instante.' },
];

const CONFIANZA = [
  { icon: BadgeCheck, title: 'Anfitriones verificados', text: 'Revisamos documentos como el Registro Nacional de Turismo antes de publicar.' },
  { icon: ShieldCheck, title: 'Pagos protegidos', text: 'Confirmamos cada pago directamente con Wompi; nunca guardamos los datos de tu tarjeta.' },
  { icon: Undo2, title: 'Cancelación clara', text: 'La política de cada experiencia se muestra antes de pagar, para que reserves con tranquilidad.' },
  { icon: HeartHandshake, title: 'Turismo que deja huella', text: 'Cada reserva apoya a familias, guías y negocios de los municipios que visitas.' },
];

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as React.CSSProperties;
const revealDelay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as React.CSSProperties;

export default async function HomePage() {
  const [{ destinations, categories, featured, businessCategories, businesses, deals, error }, t] = await Promise.all([loadHome(), getT()]);
  const heroe = HEROE.map((d) => ({ ...d, titulo: t(d.titulo) }));
  const listaJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Experiencias destacadas',
    itemListElement: featured.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/experiencias/${s.slug}`), name: s.title })),
  };
  const destinosJsonLd = destinations.map((d) => ({
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name: `${d.name}, ${d.department}`,
    description: d.summary,
    url: abs(`/destinos/${d.slug}`),
    containedInPlace: { '@type': 'AdministrativeArea', name: `${d.department}, Colombia` },
  }));

  return (
    <>
      <JsonLd data={[listaJsonLd, ...destinosJsonLd]} />
      <Header overlay />
      <main id="contenido" tabIndex={-1} className="outline-none">
        {/* ---------- Héroe a pantalla completa ---------- */}
        <section className="relative isolate flex min-h-[640px] items-end overflow-hidden pt-36 pb-36 sm:pt-28 sm:min-h-[720px] lg:min-h-[86svh] lg:pb-44">
          <HeroCarousel slides={heroe} />
          <CieloDeFiesta />
          <div className="container-tc text-white">
            <p className="animate-subir script text-4xl text-miel-300 sm:text-5xl" style={delay(100)}>
              {t('Villeta · Sasaima · La Vega')}
            </p>
            <h1 className="mt-1 max-w-4xl text-[2.6rem] leading-[1.04] font-bold sm:text-6xl lg:text-7xl">
              <TextoRevelado texto={t('Todo lo que ofrece cada municipio,')} inicio={250} />{' '}
              <TextoRevelado texto={t('en un solo lugar')} inicio={650} clasePalabra="texto-degradado" />
            </h1>
            <p className="animate-subir mt-5 max-w-2xl text-base text-white/85 sm:text-lg" style={delay(400)}>
              {t('Droguerías, panaderías, hospedajes, tiendas y restaurantes con su horario y WhatsApp, y experiencias con anfitriones locales para vivir la región.')}
            </p>
            <ul className="animate-subir mt-6 flex flex-wrap gap-2" style={delay(550)} aria-label={t('Municipios')}>
              {destinations.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/destinos/${d.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur transition hover:bg-white hover:text-selva-900"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden /> {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        {/* ---------- Buscador superpuesto (negocios primero) ---------- */}
        <div className="animate-subir container-tc relative z-10 -mt-28 lg:-mt-32" style={delay(650)}>
          <HomeSearch destinations={destinations} businessCategories={businessCategories} experienceCategories={categories} />
          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-coral-100 px-4 py-2 text-sm text-coral-600">
              {t('No pudimos cargar el catálogo en este momento. Inténtalo de nuevo en unos minutos.')}
            </p>
          )}
        </div>

        {/* ---------- Cifras y medios de pago ---------- */}
        <section className="container-tc pt-14" aria-label={t('TravelCol en cifras')}>
          <dl className="reveal grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { n: destinations.length, l: 'municipios conectados', s: '' },
              { n: destinations.reduce((a, d) => a + (d._count.businesses ?? 0), 0), l: 'negocios con horario y WhatsApp', s: '+' },
              { n: destinations.reduce((a, d) => a + d._count.services, 0), l: 'experiencias con anfitriones locales', s: '' },
              { n: Object.values(SERVICIOS_MUNICIPIO).reduce((a, l) => a + l.length, 0), l: 'bancos, hospitales y servicios en el mapa', s: '' },
            ].map((c) => (
              <div key={c.l} className="group relative overflow-hidden rounded-3xl bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5 transition hover:-translate-y-1 hover:shadow-suave sm:p-6">
                <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-naranja-500/10 transition-transform duration-500 group-hover:scale-150" aria-hidden />
                <dd className="relative text-3xl font-bold tracking-tight text-selva-900 tabular-nums sm:text-4xl"><Contador valor={c.n} sufijo={c.s} /></dd>
                <dt className="relative mt-1 text-sm text-pizarra">{t(c.l)}</dt>
              </div>
            ))}
          </dl>
          <div className="reveal mt-8 flex flex-col items-center gap-3">
            <p className="text-xs font-semibold tracking-widest text-pizarra uppercase">{t('Pagos seguros con Wompi · sin comisiones ocultas')}</p>
            <Marquesina className="w-full max-w-4xl" lenta>
              {['PSE', 'Nequi', 'Daviplata', 'Visa', 'Mastercard', 'Bancolombia', t('Efectivo en el negocio'), 'WhatsApp', t('Sello Verificado')].map((m) => (
                <span key={m} className="rounded-full border border-selva-900/10 bg-white px-4 py-1.5 text-sm font-semibold whitespace-nowrap text-selva-800 shadow-sm">{m}</span>
              ))}
            </Marquesina>
          </div>
        </section>

        {/* ---------- Municipios (lo principal) ---------- */}
        <section className="container-tc pt-16 pb-20" aria-labelledby="destinos">
          <div className="reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">{t('Lo principal: tu municipio')}</p>
              <h2 id="destinos" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t('Elige tu municipio')}</h2>
            </div>
            <Link href="/destinos" className="btn-ghost self-start sm:self-auto">{t('Ver municipios')}</Link>
          </div>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {destinations.map((d, i) => {
              const ed = destinoEditorial(d.slug);
              return (
                <li key={d.slug} className="reveal" data-reveal="zoom" style={revealDelay(i * 120)}>
                  <Inclinable className="rounded-[2rem]">
                  <Link href={`/destinos/${d.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[2rem] shadow-tarjeta sm:aspect-[16/10] md:aspect-[4/5]">
                    <Foto foto={ed.fotos[0]} sizes="(min-width: 768px) 33vw, 100vw" className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/20 to-transparent" aria-hidden />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-miel-300 uppercase">
                        <Sun className="h-3.5 w-3.5" aria-hidden /> {t(ed.clima)} · {t(ed.desdeBogota)}
                      </p>
                      <h3 className="mt-1 text-2xl font-bold">{d.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-white/80">{t(d.summary)}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold transition-transform group-hover:translate-x-1">
                        {d._count.businesses ?? 0} {t(d._count.businesses === 1 ? 'negocio' : 'negocios')} · {d._count.services} {t(d._count.services === 1 ? 'experiencia' : 'experiencias')} <ArrowRight className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                  </Link>
                  </Inclinable>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------- Comercio local por categoría ---------- */}
        <section className="relative bg-arena py-20" aria-labelledby="comercio">
          <TornEdge position="top" color="#fbf0e4" />
          <div className="container-tc">
            <div className="reveal flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">{t('Comercio local')}</p>
                <h2 id="comercio" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t('Lo que necesitas en el pueblo, a un clic')}</h2>
                <p className="mt-2 max-w-2xl text-pizarra">{t('Cada negocio muestra su horario, dirección, teléfono y WhatsApp para que llegues sin perder tiempo.')}</p>
              </div>
              <Link href="/negocios" className="btn-ghost shrink-0">{t('Ver directorio')} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {businessCategories.map((c, i) => (
                <li key={c.slug} className="reveal" data-reveal="zoom" style={revealDelay((i % 5) * 70)}>
                  <Link href={`/negocios?category=${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl shadow-tarjeta">
                    <Foto foto={fotoNegocio(c.slug)} alt="" sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-selva-950/80 via-selva-950/10 to-transparent" aria-hidden />
                    <span className="absolute top-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-naranja-600 shadow-sm transition-transform duration-300 group-hover:rotate-6">
                      <BusinessIcon icon={c.icon} className="h-4 w-4" />
                    </span>
                    <span className="absolute inset-x-3 bottom-3 text-white">
                      <span className="block text-sm font-semibold">{t(c.name)}</span>
                      <span className="text-xs text-white/80">{c._count.businesses} {t(c._count.businesses === 1 ? 'negocio' : 'negocios')}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {businesses.length > 0 && (
              <>
                <h3 className="reveal mt-16 text-2xl font-bold text-selva-900">{t('Negocios destacados')}</h3>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {businesses.map((b, i) => (
                    <div key={b.id} className="reveal" style={revealDelay((i % 3) * 100)}>
                      <BusinessCard business={b} />
                    </div>
                  ))}
                </div>
              </>
            )}
            <p className="reveal mt-8 text-sm text-pizarra">
              {t('¿Tienes un negocio?')} <Link href="/para-negocios" className="font-semibold text-naranja-700 hover:underline">{t('Publícalo con una mensualidad fija')}</Link>.
            </p>
          </div>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        {/* ---------- Experiencias (segundo plano): categorías ---------- */}
        <section className="py-20" aria-labelledby="categorias">
          <div className="container-tc">
            <div className="reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">{t('Además, vive la región')}</p>
                <h2 id="categorias" className="max-w-md text-3xl font-bold text-selva-900 sm:text-4xl">{t('Experiencias con anfitriones locales')}</h2>
              </div>
              <Link href="/experiencias" className="btn-ghost self-start sm:self-auto">{t('Ver todas las experiencias')}</Link>
            </div>
            <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
              {categories.map((c, i) => (
                <li key={c.slug} className="reveal w-40 shrink-0 snap-start sm:w-auto" style={revealDelay(i * 80)}>
                  <Link href={`/experiencias?category=${c.slug}`} className="group flex flex-col items-center text-center">
                    <span className="relative block w-full">
                      <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-[999px] border-4 border-white bg-selva-100 shadow-tarjeta ring-1 ring-transparent transition-shadow duration-300 group-hover:ring-naranja-500">
                        {FOTO_CATEGORIA[c.slug] && (
                          <Foto foto={FOTO_CATEGORIA[c.slug]} alt="" sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 160px" className="transition-transform duration-700 group-hover:scale-110" />
                        )}
                      </span>
                      <span className="absolute -bottom-6 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-white shadow-tarjeta transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6">
                        <CategoryIcon icon={c.icon} className="h-5 w-5 text-tierra-500" />
                      </span>
                    </span>
                    <span className="mt-9 font-semibold text-selva-900 group-hover:text-tierra-600">{t(c.name)}</span>
                    <span className="text-xs text-pizarra">
                      {c._count.services} {t(c._count.services === 1 ? 'experiencia' : 'experiencias')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Descuentos ---------- */}
        {deals.length > 0 && (
          <section className="relative overflow-hidden bg-gradient-to-br from-naranja-50 via-crema to-miel-100 py-16" aria-labelledby="descuentos">
            <span aria-hidden className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-naranja-200/50 blur-3xl" />
            <div className="container-tc relative">
              <div className="reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="eyebrow inline-flex items-center gap-1.5"><Percent className="h-4 w-4" aria-hidden />{t('Ofertas vigentes')}</p>
                  <h2 id="descuentos" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t('Descuentos de la semana')}</h2>
                  <p className="mt-2 max-w-2xl text-pizarra">{t('Hasta {n} % menos en experiencias con anfitriones locales. El descuento se aplica solo al pagar.', { n: Math.max(...deals.map((d) => d.discountPercent ?? 0)) })}</p>
                </div>
                <Link href="/descuentos" className="btn-primary self-start sm:self-auto">{t('Ver todos los descuentos')} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {deals.slice(0, 3).map((s, i) => (
                  <div key={s.id} className="reveal" style={revealDelay(i * 120)}>
                    <ServiceCard service={s} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Destacadas ---------- */}
        <section className={deals.length > 0 ? 'container-tc py-20' : 'container-tc pb-20'} aria-labelledby="destacadas">
          <div className="reveal">
            <p className="eyebrow">{t('Para reservar este fin de semana')}</p>
            <h2 id="destacadas" className="text-2xl font-bold text-selva-900 sm:text-3xl">{t('Experiencias destacadas')}</h2>
            {featured.some((s) => s.isDemo) && (
              <p className="mt-2 max-w-2xl text-sm text-pizarra">
                {t('Las experiencias marcadas como DEMO son datos de demostración del entorno de pruebas: no corresponden a anfitriones reales y sus precios son ilustrativos.')}
              </p>
            )}
          </div>
          {featured.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((s, i) => (
                <div key={s.id} className="reveal" style={revealDelay((i % 3) * 120)}>
                  <ServiceCard service={s} />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState title={t('Pronto verás experiencias aquí')}>{t('Estamos verificando a los primeros anfitriones de la región.')}</EmptyState>
            </div>
          )}
        </section>

        {/* ---------- Pasos ---------- */}
        <section className="relative bg-selva-50 py-20" aria-labelledby="pasos">
          <TornEdge position="top" color="#eaf7f1" />
          <div className="container-tc">
            <div className="reveal text-center">
              <p className="eyebrow">{t('Fácil y transparente')}</p>
              <h2 id="pasos" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t('Así de fácil')}</h2>
            </div>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {PASOS.map((s, i) => (
                <li key={s.n} className="reveal borde-brillo relative rounded-3xl bg-white p-7 shadow-tarjeta transition hover:-translate-y-1 hover:shadow-suave" style={{ ...revealDelay(i * 150), '--angulo-borde': `${i * 120}deg` } as React.CSSProperties}>
                  <div className="flex items-start justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-naranja-500 text-xl font-bold text-tinta">{s.n}</span>
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-naranja-100">
                      <s.icon className="h-7 w-7 text-naranja-700" aria-hidden />
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-selva-900">{t(s.title)}</h3>
                  <p className="mt-2 text-sm text-pizarra">{t(s.text)}</p>
                </li>
              ))}
            </ol>
          </div>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        {/* ---------- Confianza ---------- */}
        <section className="container-tc overflow-x-clip py-20" aria-labelledby="confianza">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="reveal" data-reveal="left">
              <p className="eyebrow">{t('¿Por qué TravelCol?')}</p>
              <h2 id="confianza" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t('Viaja tranquilo, con reglas claras')}</h2>
              <p className="mt-4 text-pizarra">
                {t('Somos una plataforma nueva y lo decimos con transparencia: preferimos pocas experiencias verificadas a un catálogo lleno de promesas.')}
              </p>
              <div className="relative mt-8 hidden aspect-[16/10] overflow-hidden rounded-[2rem] shadow-tarjeta lg:block">
                <Foto foto={FOTOS.colibri} sizes="40vw" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {CONFIANZA.map((c, i) => (
                <div key={c.title} className="reveal card flex gap-4 p-5 transition hover:-translate-y-1 hover:shadow-suave" data-reveal="right" style={revealDelay(i * 100)}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tierra-100">
                    <c.icon className="h-6 w-6 text-tierra-600" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold text-selva-900">{t(c.title)}</h3>
                    <p className="mt-1 text-sm text-pizarra">{t(c.text)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Anfitriones ---------- */}
        <section className="container-tc" aria-labelledby="anfitriones">
          <div className="reveal relative isolate overflow-hidden rounded-[2rem] px-6 py-14 text-white sm:px-12" data-reveal="zoom">
            <div className="absolute inset-0 -z-10">
              <Foto foto={FOTOS.parapente} sizes="(min-width: 1280px) 1200px, 100vw" />
              <div className="absolute inset-0 bg-gradient-to-r from-selva-950/90 via-selva-900/70 to-selva-900/20" aria-hidden />
            </div>
            <div className="max-w-xl">
              <p className="script text-3xl text-miel-300">{t('¿Eres guía, finca u operador?')}</p>
              <h2 id="anfitriones" className="text-2xl font-bold sm:text-3xl">{t('Publica tus experiencias y recibe reservas con pago en línea')}</h2>
              <p className="mt-3 text-white/80">{t('Te acompañamos en la verificación, publicamos tu oferta y te liquidamos cada reserva pagada.')}</p>
              <Link href="/proveedores" className="btn-miel boton-brillo mt-6 px-6 py-3">
                {t('Quiero ser anfitrión')} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Contacto ---------- */}
        <section className="container-tc mt-16">
          <div className="reveal aurora relative overflow-hidden rounded-3xl bg-gradient-to-r from-anil-100 via-cielo-100 to-selva-50 px-6 py-10 sm:px-12">
            <div className="franja-atardecer absolute inset-x-0 top-0 h-1.5" aria-hidden />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="script text-3xl text-anil-700">{t('¡Hola, viajero!')}</p>
                <p className="text-2xl font-bold text-selva-900">{t('¿Tienes preguntas o quieres proponer una experiencia?')}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/preguntas-frecuentes" className="btn-ghost">{t('Preguntas frecuentes')}</Link>
                <Link href="/contacto" className="btn-miel">{t('Escríbenos')}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
