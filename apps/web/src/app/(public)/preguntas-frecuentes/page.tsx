import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { FAQ, FAQ_EN, faqJsonLd } from '@/lib/faq';
import { getIdioma } from '@/lib/i18n/server';
import { traductor } from '@/lib/i18n/idioma';
import { migasJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Preguntas frecuentes: reservas, pagos, cancelaciones y viajes',
  description:
    'Resolvemos tus dudas: a cuánto quedan Villeta, Sasaima y La Vega de Bogotá, cómo pagar con PSE, Nequi o Daviplata, retracto, reembolsos, descuentos y datos personales.',
  alternates: { canonical: '/preguntas-frecuentes' },
};

export default async function FaqPage() {
  const idioma = await getIdioma();
  const tr = traductor(idioma);
  const items = idioma === 'en' ? FAQ_EN : FAQ;
  return (
    <>
      <JsonLd data={[faqJsonLd(items), migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Preguntas frecuentes', ruta: '/preguntas-frecuentes' }])]} />
      <PageHeader eyebrow={tr('Ayuda', 'Help')} title={tr('Preguntas frecuentes', 'Frequently asked questions')} />
      <section className="container-tc max-w-3xl space-y-3 py-10">
        {items.map(([q, a]) => (
          <details key={q} className="card group p-5 transition-shadow open:shadow-suave">
            <summary className="cursor-pointer list-none font-semibold text-selva-900 marker:hidden">
              <span className="flex items-center justify-between gap-4">{q}<span className="text-tierra-500 transition-transform group-open:rotate-45" aria-hidden>+</span></span>
            </summary>
            <p className="mt-3 text-pizarra">{a}</p>
          </details>
        ))}
        <p className="pt-4 text-sm text-pizarra">
          {tr('¿No encontraste tu respuesta?', 'Didn’t find your answer?')} <Link href="/contacto" className="font-semibold text-naranja-700 hover:underline">{tr('Escríbenos', 'Write to us')}</Link> {tr('o revisa el', 'or check the')} <Link href="/legal" className="font-semibold text-naranja-700 hover:underline">{tr('centro legal', 'legal center')}</Link>.
        </p>
      </section>
    </>
  );
}
