import type { Metadata } from 'next';
import { getIdioma } from '@/lib/i18n/server';
import { getTr } from '@/lib/i18n/server';
import Link from 'next/link';
import { Foto } from '@/components/ui/Foto';
import { FOTOS } from '@/lib/fotos';
import { notFound } from 'next/navigation';
import { BookOpen, CalendarDays, ExternalLink, Landmark, PartyPopper, Sparkles, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { ETAPAS, ETAPAS_EN, HISTORIAS, fechaFiesta, historiaDe, historiaEn, type Etapa } from '@/lib/historia';
import { abs, migasJsonLd } from '@/lib/seo';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const h = historiaDe((await params).slug);
  if (!h) return { title: 'Historia no encontrada' };
  const titulo = `Historia de ${h.nombre}: línea del tiempo y datos curiosos`;
  return {
    title: titulo,
    description: `${h.nombre} (Cundinamarca), fundada el ${h.fundacion}. ${h.relato[0]?.slice(0, 120)}…`,
    alternates: { canonical: `/destinos/${h.slug}/historia` },
    openGraph: { url: `/destinos/${h.slug}/historia`, title: titulo },
  };
}

export default async function HistoriaPage({ params }: Params) {
  const { slug } = await params;
  const base = historiaDe(slug);
  if (!base) notFound();
  const tr = await getTr();
  const idioma = await getIdioma();
  const h = historiaEn(base, idioma);
  const NOMBRE_ETAPA = idioma === 'en' ? ETAPAS_EN : ETAPAS;
  const otros = Object.values(HISTORIAS).filter((o) => o.slug !== h.slug);
  const etapas = (Object.keys(ETAPAS) as Etapa[]).filter((e) => h.linea.some((x) => x.etapa === e));
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: tr(`Historia de ${h.nombre}`, `History of ${h.nombre}`),
            about: { '@type': 'Place', name: `${h.nombre}, Cundinamarca, Colombia` },
            inLanguage: idioma === 'en' ? 'en' : 'es-CO',
            url: abs(`/destinos/${h.slug}/historia`),
            citation: h.fuentes.map((f) => f.url),
          },
          migasJsonLd([
            { nombre: 'Destinos', ruta: '/destinos' },
            { nombre: h.nombre, ruta: `/destinos/${h.slug}` },
            { nombre: 'Historia', ruta: `/destinos/${h.slug}/historia` },
          ]),
        ]}
      />
      <PageHeader eyebrow={h.apodo} title={tr(`Historia de ${h.nombre}`, `History of ${h.nombre}`)}>
        {tr(`Fundada el ${h.fundacion}. Antes, tierra de los ${h.pueblo.charAt(0).toLowerCase() + h.pueblo.slice(1)}.`, `Founded on ${h.fundacion}. Before that, land of the ${h.pueblo}.`)}
      </PageHeader>

      <nav aria-label={tr("Migas", "Breadcrumb")} className="container-tc pt-6 text-sm text-pizarra">
        <Link href="/destinos" className="hover:underline">{tr('Destinos', 'Destinations')}</Link> / <Link href={`/destinos/${h.slug}`} className="hover:underline">{h.nombre}</Link> / <span className="text-tinta">{tr('Historia', 'History')}</span>
      </nav>

      <section className="container-tc grid gap-10 py-10 lg:grid-cols-[1.4fr_1fr]">
        <article className="space-y-4 text-lg leading-relaxed text-tinta" data-testid="relato-historia">
          <h2 className="flex items-center gap-2 text-2xl font-bold text-selva-900"><BookOpen className="h-6 w-6 text-naranja-600" aria-hidden />{tr('Su historia', 'Its history')}</h2>
          {h.relato.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </article>
        <aside className="space-y-4">
          <dl className="card grid gap-4 p-6 text-sm">
            <div><dt className="flex items-center gap-2 text-pizarra"><Landmark className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />{tr('Fundación', 'Founded')}</dt><dd className="pl-7 font-semibold text-selva-900">{h.fundacion}</dd></div>
            <div><dt className="flex items-center gap-2 text-pizarra"><Users className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />{tr('Pueblo originario', 'Original people')}</dt><dd className="pl-7 font-semibold text-selva-900">{h.pueblo}</dd></div>
            <div><dt className="flex items-center gap-2 text-pizarra"><PartyPopper className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />{tr('Fiestas y fechas especiales', 'Festivals and special dates')}</dt>
              <dd className="pl-7">
                <ul className="mt-1 space-y-1.5">
                  {h.fiestas.map((f) => <li key={f.nombre}><span className="font-semibold text-selva-900">{f.nombre}</span> <span className="text-pizarra">· {fechaFiesta(f, idioma)}</span></li>)}
                </ul>
              </dd>
            </div>
          </dl>
          <Link href="/calendario-de-fiestas" className="btn-ghost w-full"><CalendarDays className="h-4 w-4" aria-hidden />{tr('Calendario de fiestas', 'Festival calendar')}</Link>
          <Link href={`/eventos?municipio=${h.slug}`} className="btn-primary w-full"><PartyPopper className="h-4 w-4" aria-hidden />{tr('Próximos eventos en ', 'Upcoming events in ')}{h.nombre}</Link>
        </aside>
      </section>

      <section className="relative bg-arena py-16 sm:py-20" aria-labelledby="linea-tiempo">
        <div className="container-tc">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">{tr("De los orígenes a hoy", "From the beginnings to today")}</p>
            <h2 id="linea-tiempo" className="text-3xl font-bold text-selva-900 sm:text-4xl">{tr('Línea del tiempo de ', 'Timeline of ')}{h.nombre}</h2>
            <p className="mt-3 text-pizarra">{tr(`Los momentos que definieron al municipio, en ${h.linea.length} hitos.`, `The moments that shaped the town, in ${h.linea.length} milestones.`)}</p>
            <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label={tr("Etapas", "Eras")}>
              {etapas.map((e) => (
                <li key={e} className="rounded-full border border-selva-900/10 bg-white px-3 py-1 text-xs font-semibold tracking-wide text-selva-800 uppercase">{NOMBRE_ETAPA[e]}</li>
              ))}
            </ul>
          </div>
          <ol className="relative mx-auto mt-12 max-w-5xl" data-testid="linea-tiempo">
            <span aria-hidden className="absolute top-0 bottom-0 left-4 w-px bg-gradient-to-b from-naranja-300 via-naranja-400 to-selva-600 md:left-1/2" />
            {h.linea.map((hito, i) => {
              const foto = hito.foto ? FOTOS[hito.foto] : null;
              const derecha = i % 2 === 1;
              return (
                <li key={hito.fecha + hito.titulo} className="reveal relative pb-12 pl-12 last:pb-0 md:grid md:grid-cols-2 md:gap-12 md:pl-0" style={{ '--reveal-delay': `${Math.min(i, 4) * 60}ms` } as React.CSSProperties}>
                  <span aria-hidden className="absolute top-1 left-4 z-[1] grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full bg-white shadow-sm ring-1 ring-naranja-300 md:left-1/2">
                    <span className={`h-3 w-3 rounded-full ${hito.etapa === 'hoy' ? 'bg-selva-600' : 'bg-naranja-500'}`} />
                  </span>
                  <div className={derecha ? 'md:col-start-2' : 'md:text-right'}>
                    <p className="text-xs font-semibold tracking-wider text-pizarra uppercase">{NOMBRE_ETAPA[hito.etapa]}</p>
                    <p className="mt-1 text-3xl font-bold text-naranja-700 tabular-nums">{hito.fecha}</p>
                    <h3 className="mt-1 text-xl font-semibold text-selva-900">{hito.titulo}</h3>
                    <p className="mt-2 leading-relaxed text-pizarra">{hito.texto}</p>
                  </div>
                  {foto && (
                    <figure className={`mt-4 md:mt-0 ${derecha ? 'md:col-start-1 md:row-start-1' : ''}`}>
                      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-crema shadow-suave ring-1 ring-selva-900/5">
                        <Foto foto={foto} sizes="(min-width: 768px) 30rem, 90vw" />
                      </div>
                      <figcaption className={`mt-2 text-xs text-pizarra ${derecha ? '' : 'md:text-right'}`}>{tr('Imagen de referencia · Foto: ', 'Reference image · Photo: ')}{foto.autor} (Unsplash)</figcaption>
                    </figure>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mx-auto mt-10 max-w-3xl text-center text-xs text-pizarra">{tr("Las fotografías son de referencia y no corresponden al hecho histórico. Las fechas siguen las fuentes citadas al final de la página.", "Photos are for reference only and do not show the historical event. Dates follow the sources listed at the end of the page.")}</p>
        </div>
      </section>

      <section className="container-tc py-16" aria-labelledby="curiosos">
        <p className="eyebrow">{tr("¿Sabías que…?", "Did you know…?")}</p>
        <h2 id="curiosos" className="text-3xl font-bold text-selva-900">{tr('Datos curiosos de ', 'Fun facts about ')}{h.nombre}</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="datos-curiosos">
          {h.curiosos.map((c, i) => (
            <li key={c} className="reveal card flex gap-3 p-5" data-reveal="zoom" style={{ '--reveal-delay': `${(i % 3) * 90}ms` } as React.CSSProperties}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-miel-100 text-naranja-700"><Sparkles className="h-5 w-5" aria-hidden /></span>
              <p className="text-tinta">{c}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-tc pb-6">
        <div className="rounded-2xl bg-selva-50 p-6 text-sm text-pizarra">
          <h2 className="font-semibold text-selva-900">{tr("Fuentes", "Sources")}</h2>
          <p className="mt-1">{tr(`Texto propio de TravelCol con base en estas fuentes públicas. Si eres de ${h.nombre} y tienes un dato o una corrección, `, `Original TravelCol text based on these public sources (in Spanish). If you are from ${h.nombre} and have a fact or a correction, `)}<Link href="/contacto?tipo=SUGERENCIA" className="font-semibold text-naranja-700 hover:underline">{tr('escríbenos', 'write to us')}</Link>.</p>
          <ul className="mt-3 space-y-1">
            {h.fuentes.map((f) => (
              <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-naranja-700 hover:underline">{f.nombre}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a></li>
            ))}
          </ul>
        </div>
        <p className="mt-8 text-sm text-pizarra">
          {tr('Conoce también la historia de', 'Also discover the history of')}{' '}
          {otros.map((o, i) => (
            <span key={o.slug}>{i > 0 && tr(' y ', ' and ')}<Link href={`/destinos/${o.slug}/historia`} className="font-semibold text-naranja-700 hover:underline">{o.nombre}</Link></span>
          ))}
          .
        </p>
      </section>
    </>
  );
}
