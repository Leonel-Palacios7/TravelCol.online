import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { FAQ, faqJsonLd } from '@/lib/faq';
import { migasJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Preguntas frecuentes: reservas, pagos, cancelaciones y viajes',
  description:
    'Resolvemos tus dudas: a cuánto quedan Villeta, Sasaima y La Vega de Bogotá, cómo pagar con PSE, Nequi o Daviplata, retracto, reembolsos, descuentos y datos personales.',
  alternates: { canonical: '/preguntas-frecuentes' },
};

export default function FaqPage() {
  return (
    <>
      <JsonLd data={[faqJsonLd(FAQ), migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Preguntas frecuentes', ruta: '/preguntas-frecuentes' }])]} />
      <PageHeader eyebrow="Ayuda" title="Preguntas frecuentes" />
      <section className="container-tc max-w-3xl space-y-3 py-10">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-5 transition-shadow open:shadow-suave">
            <summary className="cursor-pointer list-none font-semibold text-selva-900 marker:hidden">
              <span className="flex items-center justify-between gap-4">{q}<span className="text-tierra-500 transition-transform group-open:rotate-45" aria-hidden>+</span></span>
            </summary>
            <p className="mt-3 text-pizarra">{a}</p>
          </details>
        ))}
        <p className="pt-4 text-sm text-pizarra">
          ¿No encontraste tu respuesta? <Link href="/contacto" className="font-semibold text-naranja-700 hover:underline">Escríbenos</Link> o revisa el <Link href="/legal" className="font-semibold text-naranja-700 hover:underline">centro legal</Link>.
        </p>
      </section>
    </>
  );
}
