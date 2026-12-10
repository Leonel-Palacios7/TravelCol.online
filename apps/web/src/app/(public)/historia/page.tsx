import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Landmark, ScrollText } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { destinoEditorial } from '@/lib/destinos';
import { HISTORIAS, ORDEN_HISTORIAS } from '@/lib/historia';
import { getIdioma, getT } from '@/lib/i18n/server';
import { migasJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Historia de Villeta, Sasaima y La Vega',
  description: 'La historia real de cada municipio: pueblos panches, fundación, línea del tiempo y datos curiosos de Villeta, Sasaima y La Vega (Cundinamarca).',
  alternates: { canonical: '/historia' },
};

export default async function HistoriaPage() {
  const t = await getT();
  const idioma = await getIdioma();
  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Historia', ruta: '/historia' }])} />
      <PageHeader eyebrow={t('Memoria de la región')} title={t('La historia de nuestros pueblos')}>
        {t('Pueblos panches, caminos coloniales, trapiches y fiestas: de dónde viene cada municipio, contado con fuentes.')}
      </PageHeader>
      <section className="container-tc py-12">
        <ul className="grid gap-6 md:grid-cols-3">
          {ORDEN_HISTORIAS.map((slug, i) => {
            const h = HISTORIAS[slug]!;
            const ed = destinoEditorial(slug);
            return (
              <li key={slug} className="reveal" style={{ '--delay': `${i * 90}ms` } as React.CSSProperties}>
                <Link href={`/historia/${slug}`} className="group flex h-full flex-col overflow-hidden rounded-[2rem] bg-white shadow-tarjeta ring-1 ring-naranja-100 transition hover:-translate-y-1 hover:shadow-suave">
                  <div className="relative h-52 overflow-hidden">
                    <Foto foto={ed.fotos[2]} sizes="(min-width: 768px) 33vw, 100vw" className="transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-selva-950/80 to-transparent" />
                    <p className="absolute bottom-4 left-5 text-5xl font-bold text-white/95">{h.fundacion.iso.slice(0, 4)}</p>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="script text-xl text-naranja-600">{h.apodo[idioma]}</p>
                    <h2 className="mt-1 text-2xl font-bold text-selva-900">{h.nombre}</h2>
                    <p className="mt-2 flex-1 text-sm text-pizarra">{h.relato[0]![idioma].split('. ')[0]}.</p>
                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-selva-900/10 pt-4 text-xs">
                      <div><dt className="flex items-center gap-1 text-pizarra"><Landmark className="h-3.5 w-3.5" aria-hidden />{t('Fundación')}</dt><dd className="mt-0.5 font-semibold text-selva-900">{idioma === 'en' ? h.fundacion.iso : h.fundacion.fecha}</dd></div>
                      <div><dt className="flex items-center gap-1 text-pizarra"><ScrollText className="h-3.5 w-3.5" aria-hidden />{t('Hitos')}</dt><dd className="mt-0.5 font-semibold text-selva-900">{h.lineaTiempo.length}</dd></div>
                    </dl>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-naranja-700">{t('Leer su historia')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-10 text-center text-xs text-pizarra">{t('Reseñas basadas en fuentes públicas (enlazadas en cada página). Si la alcaldía publica una versión oficial distinta, prevalece la de la alcaldía.')}</p>
      </section>
    </>
  );
}
