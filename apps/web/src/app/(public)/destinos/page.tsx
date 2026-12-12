import type { Metadata } from 'next';
import { destinoEnIdioma, textoDestino } from '@/lib/destinos-en';
import { getIdioma, getTr } from '@/lib/i18n/server';
import Link from 'next/link';
import { ArrowRight, Clock, Sun } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/lib/i18n/server';
import { Foto } from '@/components/ui/Foto';
import { EmptyState } from '@/components/ui/EmptyState';
import { JsonLd } from '@/components/seo/JsonLd';
import { apiGetOrNull } from '@/lib/api-server';
import { destinoEditorial } from '@/lib/destinos';
import { abs, migasJsonLd } from '@/lib/seo';
import type { DestinationRow } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Destinos turísticos cerca de Bogotá: Villeta, Sasaima y La Vega',
  description:
    'Descubre Villeta, Sasaima y La Vega en Cundinamarca: cascadas, lagunas, trapiches, fincas cafeteras y aventura a pocas horas de Bogotá. Reserva con anfitriones locales.',
  alternates: { canonical: '/destinos' },
  openGraph: { url: '/destinos', title: 'Destinos turísticos cerca de Bogotá' },
};

const ORDEN_MUNICIPIOS = ['sasaima', 'villeta', 'la-vega'];
function posicion(slug: string) {
  const i = ORDEN_MUNICIPIOS.indexOf(slug);
  return i === -1 ? ORDEN_MUNICIPIOS.length : i;
}

export default async function DestinosPage() {
  const tl = (await getT()).listados;
  const tr = await getTr();
  const idioma = await getIdioma();
  // Orden pedido por Leonel (11-dic): Sasaima, Villeta y La Vega; los demás después, por nombre.
  const destinos = ((await apiGetOrNull<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 })) ?? []).sort(
    (a, b) => posicion(a.slug) - posicion(b.slug) || a.name.localeCompare(b.name, 'es'),
  );
  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Municipios', ruta: '/destinos' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: destinos.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/destinos/${d.slug}`), name: d.name })),
          },
        ]}
      />
      <PageHeader eyebrow={tl.destinosAntes} title={tl.destinosTitulo}>
        {tl.destinosTexto}
      </PageHeader>
      <section className="container-tc overflow-x-clip py-12">
        {destinos.length === 0 ? (
          <EmptyState title={tr("No pudimos cargar los destinos", "We couldn’t load the destinations")}>{tr("Inténtalo de nuevo en unos minutos.", "Please try again in a few minutes.")}</EmptyState>
        ) : (
          <ul className="grid gap-8">
            {destinos.map((d, i) => {
              const ed = destinoEnIdioma(d.slug, destinoEditorial(d.slug), idioma);
              return (
                <li key={d.slug} className="reveal" data-reveal={i % 2 ? 'right' : 'left'}>
                  <article className="group grid overflow-hidden rounded-[2rem] bg-white shadow-tarjeta ring-1 ring-naranja-100 md:grid-cols-[1.1fr_1fr]">
                    <div className={`relative min-h-64 overflow-hidden md:min-h-80 ${i % 2 ? 'md:order-2' : ''}`}>
                      <Foto foto={ed.fotos[0]} sizes="(min-width: 768px) 55vw, 100vw" prioridad={i === 0} className="transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <div className="flex flex-col justify-center p-7 sm:p-10">
                      <p className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-wide text-naranja-700 uppercase">
                        <span className="inline-flex items-center gap-1"><Sun className="h-3.5 w-3.5" aria-hidden />{ed.clima}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{ed.desdeBogota}</span>
                      </p>
                      <h2 className="mt-2 text-3xl font-bold text-selva-900">{d.name}</h2>
                      <p className="mt-2 text-pizarra">{textoDestino(d.slug, 'summary', d.summary, idioma)}</p>
                      <ul className="mt-5 flex flex-wrap gap-2">
                        {ed.imperdibles.map((t) => (
                          <li key={t} className="rounded-full bg-naranja-50 px-3 py-1 text-xs font-medium text-selva-900 ring-1 ring-naranja-100">{t}</li>
                        ))}
                      </ul>
                      <Link href={`/destinos/${d.slug}`} className="btn-primary mt-7 self-start px-6 py-3">
                        {tr('Explorar ', 'Explore ')}{d.name} <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
