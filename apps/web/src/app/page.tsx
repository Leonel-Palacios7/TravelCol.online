import Link from 'next/link';
import { ArrowRight, BadgeCheck, Clock, CreditCard, HeartHandshake, Map, MapPin, ShieldCheck, Sun, Undo2 } from 'lucide-react';
import { nombreCategoria } from '@/lib/i18n/categorias';
import type { ServiceCardDto } from '@travelcol/contracts';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { HomeSearch } from '@/components/negocios/HomeSearch';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { VitrinaTemporada } from '@/components/extras/VitrinaTemporada';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { CategoryIcon } from '@/components/catalog/CategoryIcon';
import { TornEdge } from '@/components/ui/TornEdge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Foto } from '@/components/ui/Foto';
import { HeroCarousel, type Diapositiva } from '@/components/motion/HeroCarousel';
import { TituloAnimado } from '@/components/motion/TituloAnimado';
import { TarjetaFoco } from '@/components/motion/TarjetaFoco';
import { Marquesina } from '@/components/motion/Marquesina';
import { JsonLd } from '@/components/seo/JsonLd';
import { apiGet } from '@/lib/api-server';
import { FOTOS, FOTO_CATEGORIA, fotoNegocio } from '@/lib/fotos';
import { destinoEditorial } from '@/lib/destinos';
import { abs } from '@/lib/seo';
import type { BusinessCategoryRow, BusinessPublic, CategoryRow, DestinationRow, OffersResponse, Paged } from '@/lib/types';
import { TarjetaOfertaHospedaje } from '@/components/ofertas/TarjetaOfertaHospedaje';
import { moduloActivo } from '@/lib/modulos';
import { getIdioma, getT } from '@/lib/i18n/server';
import { fiestaActiva } from '@/lib/fiesta';
import { destinoEnIdioma, textoDestino } from '@/lib/destinos-en';
import { CieloFiesta } from '@/components/fiesta/CieloFiesta';
import { AvisoFiesta } from '@/components/fiesta/AvisoFiesta';

const FOTOS_HEROE = [FOTOS.heroe, FOTOS.cascada, FOTOS.calleColonial, FOTOS.canaAzucar, FOTOS.fincaPiscina, FOTOS.sendero];

export const revalidate = 60;

async function loadHome() {
  // Los negocios no deben tumbar el inicio si su endpoint falla.
  const [businessCategories, businessPage, offers] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<Paged<BusinessPublic>>('/businesses?pageSize=6', { auth: false, revalidate: 60 }).catch(() => null),
    apiGet<OffersResponse>('/offers', { auth: false, revalidate: 60 }).catch(() => null),
  ]);
  const businesses = businessPage?.items ?? [];
  try {
    const [destinations, categories, featured] = await Promise.all([
      apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
      apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }),
      moduloActivo('experiencias') ? apiGet<ServiceCardDto[]>('/services/featured', { auth: false, revalidate: 60 }) : Promise.resolve([]),
    ]);
    return { destinations, categories, featured, businessCategories, businesses, offers, error: false };
  } catch {
    return { destinations: [], categories: [], featured: [], businessCategories, businesses, offers, error: true };
  }
}

const ICONOS_PASOS = [Map, Clock, CreditCard];
const ICONOS_CONFIANZA = [BadgeCheck, ShieldCheck, Undo2, HeartHandshake];

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as React.CSSProperties;
const revealDelay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as React.CSSProperties;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ fiesta?: string }> }) {
  const [{ destinations, categories, featured, businessCategories, businesses, offers, error }, tt] = await Promise.all([loadHome(), getT()]);
  const t = tt.inicio;
  const idioma = await getIdioma();
  const fiesta = fiestaActiva({ demo: (await searchParams).fiesta === 'demo', idioma });
  const HEROE: Diapositiva[] = FOTOS_HEROE.map((foto, i) => ({ foto, titulo: t.heroe[i] ?? '' }));
  const PASOS = t.pasos.map((p, i) => ({ ...p, n: i + 1, icon: ICONOS_PASOS[i]! }));
  const CONFIANZA = t.confianza.map((c, i) => ({ ...c, icon: ICONOS_CONFIANZA[i]! }));
  const pl = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  const conExperiencias = moduloActivo('experiencias');
  // Inicio: hasta 3 ofertas, mezclando experiencias y hospedaje.
  const ofertasInicio = [
    ...(offers?.experiences ?? []).slice(0, 2).map((s) => ({ tipo: 'exp' as const, s })),
    ...(offers?.lodging ?? []).slice(0, 1).map((o) => ({ tipo: 'hos' as const, o })),
  ];
  const mayorOferta = Math.max(0, ...(offers?.experiences.map((e) => e.promo?.percent ?? 0) ?? []), ...(offers?.lodging.map((l) => l.promo.percent) ?? []));
  // Con muchas categorías, el inicio muestra las 10 con más negocios; el resto, en el directorio.
  const topCategorias = [...businessCategories].sort((a, b) => b._count.businesses - a._count.businesses).slice(0, 10);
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
          <HeroCarousel slides={HEROE} />
          {/* Velo oscuro arriba: el menú blanco se lee aunque la foto sea clara (contraste AA). */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-selva-950/70 via-selva-950/30 to-transparent" aria-hidden data-testid="velo-encabezado" />
          {fiesta && <CieloFiesta />}
          <div className="container-tc text-white">
            {fiesta && <AvisoFiesta titulo={fiesta.titulo} detalle={fiesta.detalle} llamado={idioma === 'en' ? 'tap the sky to celebrate' : undefined} />}
            <p className="animate-subir script text-4xl text-miel-300 sm:text-5xl" style={delay(100)}>
              Villeta · Sasaima · La Vega
            </p>
            <h1 className="mt-1 max-w-4xl text-[2.6rem] leading-[1.04] font-bold sm:text-6xl lg:text-7xl" style={delay(250)}>
              <TituloAnimado partes={[{ texto: t.tituloA }, { texto: t.tituloB, className: 'text-miel-400' }]} retraso={0.35} />
            </h1>
            <p className="animate-subir mt-5 max-w-2xl text-base text-white/85 sm:text-lg" style={delay(400)}>
              {t.bajada}
            </p>
            <ul className="animate-subir mt-6 flex flex-wrap gap-2" style={delay(550)} aria-label={tt.nav.municipios}>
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
          <HomeSearch destinations={destinations} businessCategories={businessCategories} experienceCategories={categories} conExperiencias={conExperiencias} />
          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-coral-100 px-4 py-2 text-sm text-coral-600">
              {t.errorCatalogo}
            </p>
          )}
        </div>

        {/* ---------- Municipios (lo principal) ---------- */}
        <section className="container-tc py-20" aria-labelledby="destinos">
          <div className="reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">{t.municipiosAntes}</p>
              <h2 id="destinos" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t.municipiosTitulo}</h2>
            </div>
            <Link href="/destinos" className="btn-ghost self-start sm:self-auto">{t.verMunicipios}</Link>
          </div>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {destinations.map((d, i) => {
              const ed = destinoEnIdioma(d.slug, destinoEditorial(d.slug), idioma);
              return (
                <li key={d.slug} className="reveal" data-reveal="zoom" style={revealDelay(i * 120)}>
                  <TarjetaFoco className="rounded-[2rem]">
                  <Link href={`/destinos/${d.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[2rem] shadow-tarjeta transition-shadow duration-500 hover:shadow-suave sm:aspect-[16/10] md:aspect-[4/5]">
                    <Foto foto={ed.fotos[0]} sizes="(min-width: 768px) 33vw, 100vw" className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/20 to-transparent" aria-hidden />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-miel-300 uppercase">
                        <Sun className="h-3.5 w-3.5" aria-hidden /> {ed.clima} · {ed.desdeBogota}
                      </p>
                      <h3 className="mt-1 text-2xl font-bold">{d.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-white/80">{textoDestino(d.slug, 'summary', d.summary, idioma)}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold transition-transform group-hover:translate-x-1">
                        {pl(d._count.businesses ?? 0, t.negocio, t.negocios)} · {pl(d._count.services, t.experiencia, t.experienciasPl)} <ArrowRight className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                  </Link>
                  </TarjetaFoco>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------- Ofertas vigentes ---------- */}
        {ofertasInicio.length > 0 && (
          <section className="container-tc pb-20" aria-labelledby="ofertas">
            <div className="reveal relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-naranja-100 via-crema to-coral-100 p-6 ring-1 ring-naranja-200 sm:p-10">
              <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="eyebrow">{t.ofertasAntes}</p>
                  <h2 id="ofertas" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t.ofertasTitulo}</h2>
                  <p className="mt-2 max-w-xl text-pizarra">
                    {mayorOferta > 0 && <strong className="text-coral-600">{t.hasta(mayorOferta)}</strong>}
                    {t.ofertasTexto}
                  </p>
                </div>
                <Link href="/ofertas" className="btn-primary shrink-0">{t.verOfertas} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              <div className="relative mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {ofertasInicio.map((x, i) => (
                  <div key={x.tipo === 'exp' ? x.s.id : x.o.room.id} className="reveal" style={revealDelay(i * 110)}>
                    {x.tipo === 'exp' ? <ServiceCard service={x.s} /> : <TarjetaOfertaHospedaje oferta={x.o} />}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Comercio local por categoría ---------- */}
        <section className="relative bg-arena py-20" aria-labelledby="comercio">
          <TornEdge position="top" color="#fbf0e4" />
          <div className="container-tc">
            <div className="reveal flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">{t.comercioAntes}</p>
                <h2 id="comercio" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t.comercioTitulo}</h2>
                <p className="mt-2 max-w-2xl text-pizarra">{t.comercioTexto}</p>
              </div>
              <Link href="/negocios" className="btn-ghost shrink-0">{t.verDirectorio} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {topCategorias.map((c, i) => (
                <li key={c.slug} className="reveal" data-reveal="zoom" style={revealDelay((i % 5) * 70)}>
                  <Link href={`/negocios?category=${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl shadow-tarjeta">
                    <Foto foto={fotoNegocio(c.slug)} alt="" sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="transition-transform duration-700 ease-[var(--ease-viaje)] group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-selva-950/80 via-selva-950/10 to-transparent" aria-hidden />
                    <span className="absolute top-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-naranja-600 shadow-sm transition-transform duration-300 group-hover:rotate-6">
                      <BusinessIcon icon={c.icon} className="h-4 w-4" />
                    </span>
                    <span className="absolute inset-x-3 bottom-3 text-white">
                      <span className="block text-sm font-semibold">{nombreCategoria(c, idioma)}</span>
                      <span className="text-xs text-white/80">{pl(c._count.businesses, t.negocio, t.negocios)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {businessCategories.length > topCategorias.length && (
              <Marquesina className="reveal mt-8" etiqueta={t.verCategorias(businessCategories.length)} segundos={Math.max(30, businessCategories.length * 2.5)}>
                {businessCategories.map((c) => (
                  <Link key={c.slug} href={`/negocios?category=${c.slug}`} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-selva-900 shadow-sm ring-1 ring-selva-900/5 transition hover:text-naranja-700 hover:ring-naranja-400">
                    <BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" /> {nombreCategoria(c, idioma)}
                  </Link>
                ))}
              </Marquesina>
            )}
            {businessCategories.length > topCategorias.length && (
              <p className="reveal mt-5 text-right">
                <Link href="/negocios" className="inline-flex items-center gap-1 text-sm font-semibold text-naranja-700 hover:underline">
                  {t.verCategorias(businessCategories.length)} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </p>
            )}

            <VitrinaTemporada lugar="inicio" className="mt-16" />
            {businesses.length > 0 && (
              <>
                <h3 className="reveal mt-16 text-2xl font-bold text-selva-900">{t.destacados}</h3>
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
              {t.tienesNegocio} <Link href="/para-negocios" className="font-semibold text-naranja-700 hover:underline">{t.publicalo}</Link>.
            </p>
          </div>
          <TornEdge position="bottom" color="#fffaf5" />
        </section>

        {conExperiencias && (
          <>
        {/* ---------- Experiencias (segundo plano): categorías ---------- */}
        <section className="py-20" aria-labelledby="categorias">
          <div className="container-tc">
            <div className="reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">{t.expAntes}</p>
                <h2 id="categorias" className="max-w-md text-3xl font-bold text-selva-900 sm:text-4xl">{t.expTitulo}</h2>
              </div>
              <Link href="/experiencias" className="btn-ghost self-start sm:self-auto">{t.verExperiencias}</Link>
            </div>
            <ul className="carrusel-categorias -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pt-1 pb-8 sm:-mx-6 sm:px-6" aria-label={t.categoriasExp}>
              {categories.map((c, i) => (
                <li key={c.slug} className="reveal w-40 shrink-0 snap-start sm:w-48" style={revealDelay(Math.min(i, 5) * 80)}>
                  <Link href={`/experiencias?category=${c.slug}`} className="group flex flex-col items-center text-center">
                    <span className="relative block w-full">
                      <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-[999px] border-4 border-white bg-selva-100 shadow-tarjeta">
                        {FOTO_CATEGORIA[c.slug] && (
                          <Foto foto={FOTO_CATEGORIA[c.slug]} alt="" sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 160px" className="transition-transform duration-700 group-hover:scale-110" />
                        )}
                      </span>
                      <span className="absolute -bottom-6 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-white shadow-tarjeta transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6">
                        <CategoryIcon icon={c.icon} className="h-5 w-5 text-tierra-500" />
                      </span>
                    </span>
                    <span className="mt-9 font-semibold text-selva-900 group-hover:text-tierra-600">{nombreCategoria(c, idioma)}</span>
                    <span className="text-xs text-pizarra">
                      {pl(c._count.services, t.experiencia, t.experienciasPl)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Destacadas ---------- */}
        <section className="container-tc pb-20" aria-labelledby="destacadas">
          <div className="reveal">
            <p className="eyebrow">{t.destacadasAntes}</p>
            <h2 id="destacadas" className="text-2xl font-bold text-selva-900 sm:text-3xl">{t.destacadasTitulo}</h2>
            {featured.some((s) => s.isDemo) && (
              <p className="mt-2 max-w-2xl text-sm text-pizarra">
                {t.demoA} <strong>DEMO</strong> {t.demoB}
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
              <EmptyState title={t.prontoTitulo}>{t.prontoTexto}</EmptyState>
            </div>
          )}
        </section>

          </>
        )}

        {/* ---------- Pasos ---------- */}
        <section className="relative bg-selva-50 py-20" aria-labelledby="pasos">
          <TornEdge position="top" color="#eaf7f1" />
          <div className="container-tc">
            <div className="reveal text-center">
              <p className="eyebrow">{t.pasosAntes}</p>
              <h2 id="pasos" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t.pasosTitulo}</h2>
            </div>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {PASOS.map((s, i) => (
                <li key={s.n} className="reveal relative rounded-3xl bg-white p-7 shadow-tarjeta transition hover:-translate-y-1 hover:shadow-suave" style={revealDelay(i * 150)}>
                  <div className="flex items-start justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-naranja-500 text-xl font-bold text-tinta">{s.n}</span>
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-naranja-100">
                      <s.icon className="h-7 w-7 text-naranja-700" aria-hidden />
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-selva-900">{s.title}</h3>
                  <p className="mt-2 text-sm text-pizarra">{s.text}</p>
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
              <p className="eyebrow">{t.confianzaAntes}</p>
              <h2 id="confianza" className="text-3xl font-bold text-selva-900 sm:text-4xl">{t.confianzaTitulo}</h2>
              <p className="mt-4 text-pizarra">
                {t.confianzaTexto}
              </p>
              <div className="relative mt-8 hidden aspect-[16/10] overflow-hidden rounded-[2rem] shadow-tarjeta lg:block">
                <Foto foto={FOTOS.colibri} sizes="40vw" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {CONFIANZA.map((t, i) => (
                <TarjetaFoco key={t.title} inclinar={false} className="rounded-xl2">
                <div className="reveal card flex h-full gap-4 p-5 transition hover:-translate-y-1 hover:shadow-suave" data-reveal="right" style={revealDelay(i * 100)}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tierra-100">
                    <t.icon className="h-6 w-6 text-tierra-600" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold text-selva-900">{t.title}</h3>
                    <p className="mt-1 text-sm text-pizarra">{t.text}</p>
                  </div>
                </div>
                </TarjetaFoco>
              ))}
            </div>
          </div>
        </section>

        {conExperiencias && (
          <>
        {/* ---------- Anfitriones ---------- */}
        <section className="container-tc" aria-labelledby="anfitriones">
          <div className="reveal relative isolate overflow-hidden rounded-[2rem] px-6 py-14 text-white sm:px-12" data-reveal="zoom">
            <div className="absolute inset-0 -z-10">
              <Foto foto={FOTOS.parapente} sizes="(min-width: 1280px) 1200px, 100vw" />
              <div className="absolute inset-0 bg-gradient-to-r from-selva-950/90 via-selva-900/70 to-selva-900/20" aria-hidden />
            </div>
            <div className="max-w-xl">
              <p className="script text-3xl text-miel-300">{t.anfitrionAntes}</p>
              <h2 id="anfitriones" className="text-2xl font-bold sm:text-3xl">{t.anfitrionTitulo}</h2>
              <p className="mt-3 text-white/80">{t.anfitrionTexto}</p>
              <Link href="/proveedores" className="btn-miel mt-6 px-6 py-3">
                {t.anfitrionBoton} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

          </>
        )}

        {/* ---------- Contacto ---------- */}
        <section className="container-tc mt-16">
          <div className="reveal aurora relative overflow-hidden rounded-3xl bg-gradient-to-r from-anil-100 via-cielo-100 to-selva-50 px-6 py-10 sm:px-12">
            <div className="franja-atardecer absolute inset-x-0 top-0 h-1.5" aria-hidden />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="script text-3xl text-anil-700">{t.holaViajero}</p>
                <p className="text-2xl font-bold text-selva-900">{t.preguntas}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/preguntas-frecuentes" className="btn-ghost">{t.faq}</Link>
                <Link href="/contacto" className="btn-miel">{t.escribenos}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
