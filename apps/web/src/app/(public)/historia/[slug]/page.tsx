import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight, BookOpen, CalendarHeart, Candy, Church, Coffee, Droplets, ExternalLink, Landmark, MapPinned, Mountain, Sparkles, Tag, Thermometer, Users,
  type LucideIcon,
} from 'lucide-react';
import { Foto } from '@/components/ui/Foto';
import { TornEdge } from '@/components/ui/TornEdge';
import { JsonLd } from '@/components/seo/JsonLd';
import { destinoEditorial } from '@/lib/destinos';
import { FOTOS } from '@/lib/fotos';
import { fiestasDelAno, hoyBogota } from '@/lib/fiestas';
import { HISTORIAS, ORDEN_HISTORIAS, type DatoCurioso } from '@/lib/historia';
import { getIdioma, getT } from '@/lib/i18n/server';
import { LOCALE } from '@/lib/i18n/core';
import { abs, migasJsonLd } from '@/lib/seo';

type Params = { params: Promise<{ slug: string }> };

const ICONOS: Record<DatoCurioso['icono'], LucideIcon> = {
  montana: Mountain, termometro: Thermometer, personas: Users, mapa: MapPinned, dulce: Candy, iglesia: Church, nombre: Tag, estrella: Sparkles, agua: Droplets, cafe: Coffee,
};

export function generateStaticParams() {
  return ORDEN_HISTORIAS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const h = HISTORIAS[(await params).slug];
  if (!h) return {};
  return {
    title: `Historia de ${h.nombre}: fundación, línea del tiempo y datos curiosos`,
    description: `${h.nombre} (Cundinamarca) fue fundada el ${h.fundacion.fecha}. Conoce sus pueblos originarios, su línea del tiempo, datos curiosos y fiestas.`,
    alternates: { canonical: `/historia/${h.slug}` },
  };
}

export default async function HistoriaMunicipioPage({ params }: Params) {
  const { slug } = await params;
  const h = HISTORIAS[slug];
  if (!h) notFound();
  const t = await getT();
  const idioma = await getIdioma();
  const ed = destinoEditorial(slug);
  const ano = Number(hoyBogota().slice(0, 4));
  const fiestas = fiestasDelAno(ano).filter((f) => f.ambito === slug);
  const edad = ano - Number(h.fundacion.iso.slice(0, 4));
  const fechaLarga = (iso: string, conDia = true) =>
    new Intl.DateTimeFormat(LOCALE[idioma], { timeZone: 'UTC', month: 'long', ...(conDia ? { day: 'numeric' } : {}) }).format(new Date(`${iso}T00:00:00Z`));
  const otros = ORDEN_HISTORIAS.filter((s) => s !== slug);

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Historia', ruta: '/historia' }, { nombre: h.nombre, ruta: `/historia/${slug}` }]),
          { '@context': 'https://schema.org', '@type': 'Article', headline: `Historia de ${h.nombre}`, inLanguage: 'es-CO', url: abs(`/historia/${slug}`), about: { '@type': 'City', name: h.nombre, containedInPlace: 'Cundinamarca, Colombia' } },
        ]}
      />
      <section className="relative isolate overflow-hidden bg-selva-950 text-white">
        <Foto foto={ed.fotos[2]} sizes="100vw" prioridad className="opacity-45" />
        <span className="absolute inset-0 bg-gradient-to-r from-selva-950 via-selva-950/75 to-transparent" />
        <div className="relative container-tc py-16 sm:py-24">
          <nav aria-label={t('Ruta de navegación')} className="text-xs text-white/70">
            <Link href="/historia" className="hover:underline">{t('Historia')}</Link> / <span>{h.nombre}</span>
          </nav>
          <p className="script mt-4 text-3xl text-naranja-200">{h.apodo[idioma]}</p>
          <h1 className="mt-1 text-4xl font-bold sm:text-6xl">{t('Historia de {nombre}', { nombre: h.nombre })}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">{t('Fundada el {fecha}: {anos} años de historia.', { fecha: idioma === 'en' ? `${fechaLarga(h.fundacion.iso)} ${h.fundacion.iso.slice(0, 4)}` : h.fundacion.fecha, anos: String(edad) })}</p>
          <dl className="mt-8 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { k: t('Fundación'), v: h.fundacion.por[idioma] },
              { k: t('Pueblos originarios'), v: h.pueblosOriginarios[idioma] },
              { k: t('Patrono'), v: h.patrono[idioma] },
              { k: t('Gentilicio'), v: h.gentilicio[idioma] },
            ].map((x) => (
              <div key={x.k} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
                <dt className="text-xs font-semibold tracking-wide text-miel-300 uppercase">{x.k}</dt>
                <dd className="mt-1 text-sm leading-snug">{x.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <TornEdge position="bottom" color="#fffaf5" />
      </section>

      <section className="container-tc grid gap-12 py-14 lg:grid-cols-[1.4fr_1fr]">
        <article>
          <p className="eyebrow flex items-center gap-2"><BookOpen className="h-4 w-4" aria-hidden />{t('Reseña histórica')}</p>
          <div className="mt-4 space-y-5 text-lg leading-relaxed text-tinta">
            {h.relato.map((p, i) => (
              <p key={i} className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:text-6xl first-letter:leading-[0.9] first-letter:font-bold first-letter:text-naranja-600' : ''}>{p[idioma]}</p>
            ))}
          </div>
        </article>
        <aside className="space-y-4">
          <p className="eyebrow flex items-center gap-2"><Sparkles className="h-4 w-4" aria-hidden />{t('Datos curiosos')}</p>
          <ul className="grid gap-3">
            {h.datos.map((d) => {
              const Icono = ICONOS[d.icono];
              return (
                <li key={d.dato.es} className="flex gap-3 rounded-2xl bg-white p-4 shadow-tarjeta ring-1 ring-naranja-100">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-naranja-50 text-naranja-600"><Icono className="h-5 w-5" aria-hidden /></span>
                  <div>
                    <p className="font-semibold text-selva-900">{d.dato[idioma]}</p>
                    <p className="text-sm text-pizarra">{d.detalle[idioma]}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </section>

      <section className="bg-arena py-16" aria-labelledby="linea">
        <div className="container-tc">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="eyebrow flex items-center gap-2"><Landmark className="h-4 w-4" aria-hidden />{t('Línea del tiempo')}</p>
              <h2 id="linea" className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl">{t('De los pueblos panches a hoy')}</h2>
              <p className="mt-2 text-pizarra">{t('Los momentos que definieron a {nombre}, en orden.', { nombre: h.nombre })}</p>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label={t('Épocas')}>
              {[...new Map(h.lineaTiempo.map((x) => [x.era.es, x.era])).values()].map((era) => (
                <li key={era.es} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-selva-800 ring-1 ring-selva-900/10">{era[idioma]}</li>
              ))}
            </ul>
          </div>

          <ol className="relative mt-12 before:absolute before:top-0 before:bottom-0 before:left-[15px] before:w-px before:bg-gradient-to-b before:from-naranja-300 before:via-selva-700/40 before:to-naranja-300 lg:before:left-1/2">
            {h.lineaTiempo.map((hito, i) => {
              const derecha = i % 2 === 1;
              return (
                <li key={hito.fecha} className="relative pb-10 pl-12 last:pb-0 lg:grid lg:grid-cols-2 lg:gap-16 lg:pl-0">
                  <span aria-hidden className="absolute top-6 left-[9px] z-10 h-3.5 w-3.5 rounded-full bg-naranja-500 ring-4 ring-arena lg:left-1/2 lg:-ml-[7px]" />
                  <article
                    className={`reveal overflow-hidden rounded-[1.5rem] bg-white shadow-tarjeta ring-1 ring-selva-900/5 ${derecha ? 'lg:col-start-2' : 'lg:col-start-1'}`}
                    data-reveal={derecha ? 'right' : 'left'}
                  >
                    <div className="relative h-44 overflow-hidden sm:h-52">
                      <Foto foto={FOTOS[hito.foto]} alt="" sizes="(min-width: 1024px) 40vw, 100vw" />
                      <span className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/20 to-transparent" />
                      <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[0.7rem] font-semibold tracking-wide text-selva-900 uppercase">{hito.era[idioma]}</span>
                      <p className="absolute bottom-3 left-4 text-3xl font-bold text-white sm:text-4xl">{t(hito.fecha)}</p>
                    </div>
                    <div className="p-5 sm:p-6">
                      <h3 className="text-lg font-semibold text-selva-900">{hito.titulo[idioma]}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-pizarra">{hito.texto[idioma]}</p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
          <p className="mt-8 text-center text-xs text-pizarra">{t('Fotografías de referencia de la región; no corresponden al hecho histórico.')}</p>
        </div>
      </section>

      <section className="container-tc py-14" aria-labelledby="fiestas">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-2"><CalendarHeart className="h-4 w-4" aria-hidden />{t('Fiestas y fechas especiales')}</p>
            <h2 id="fiestas" className="mt-1 text-3xl font-bold text-selva-900">{t('Cuándo celebra {nombre}', { nombre: h.nombre })}</h2>
          </div>
          <Link href={`/fiestas?municipio=${slug}`} className="btn-ghost">{t('Ver el calendario de fiestas')}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fiestas.map((f) => (
            <li key={f.id} className="rounded-2xl bg-white p-5 shadow-tarjeta ring-1 ring-naranja-100">
              <p className="text-xs font-semibold tracking-wide text-naranja-700 uppercase">{f.confirmada ? fechaLarga(f.fecha) : `${fechaLarga(f.fecha, false)} · ${t('fecha por confirmar')}`}</p>
              <p className="mt-1 font-semibold text-selva-900">{f.nombre[idioma]}</p>
              <p className="mt-1 text-sm text-pizarra">{f.descripcion[idioma]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-tc pb-16">
        <div className="grid gap-6 rounded-[2rem] bg-selva-900 p-8 text-white sm:p-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold">{t('Vive la historia en persona')}</h2>
            <p className="mt-2 text-white/80">{t('Recorre sus sitios, come en sus restaurantes y quédate en sus hospedajes locales.')}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/destinos/${slug}`} className="btn-primary">{t('Qué visitar en {nombre}', { nombre: h.nombre })}</Link>
              <Link href={`/negocios?destination=${slug}`} className="btn-ghost bg-white/10 text-white hover:bg-white/20">{t('Comercios locales')}</Link>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-miel-300">{t('Otras historias')}</p>
            <ul className="mt-2 space-y-2">
              {otros.map((s) => (
                <li key={s}><Link href={`/historia/${s}`} className="inline-flex items-center gap-1.5 hover:underline">{HISTORIAS[s]!.nombre} · {HISTORIAS[s]!.fundacion.iso.slice(0, 4)}<ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link></li>
              ))}
            </ul>
            <p className="mt-6 text-sm font-semibold text-miel-300">{t('Fuentes')}</p>
            <ul className="mt-2 space-y-1 text-sm text-white/80">
              {h.fuentes.map((f) => (
                <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">{f.nombre}<ExternalLink className="h-3 w-3" aria-hidden /></a></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
