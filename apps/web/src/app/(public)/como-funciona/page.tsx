import type { Metadata } from 'next';
import Link from 'next/link';
import { getIdioma } from '@/lib/i18n/server';
import { traductor } from '@/lib/i18n/idioma';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata: Metadata = { title: 'Cómo funciona', description: 'Cómo reservar y pagar experiencias en TravelCol.online.' };

const STEPS_EN = [
  ['Search', 'Filter by destination, type of experience, date and number of people. Each listing shows price, duration, requirements and cancellation policy.'],
  ['Book', 'Choose a date and time. We calculate the total on our server and hold your spots for a few minutes while you complete the payment.'],
  ['Pay with Wompi', 'We take you to Wompi’s secure checkout. TravelCol never receives or stores your card details.'],
  ['Verified confirmation', 'Your booking is confirmed only when Wompi notifies us of the approved payment and we verify its signature, amount and reference. Returning from checkout is not enough.'],
  ['Enjoy the experience', 'The provider receives your booking in their dashboard. After the experience you can leave a verified review.'],
];

const STEPS = [
  ['Busca', 'Filtra por destino, tipo de experiencia, fecha y número de personas. Cada ficha muestra precio, duración, requisitos y política de cancelación.'],
  ['Reserva', 'Elige fecha y horario. Calculamos el total en nuestro servidor y apartamos tus cupos durante unos minutos mientras completas el pago.'],
  ['Paga con Wompi', 'Te llevamos al checkout seguro de Wompi. TravelCol nunca recibe ni guarda los datos de tu tarjeta.'],
  ['Confirmación verificada', 'Tu reserva se confirma solo cuando Wompi nos notifica el pago aprobado y verificamos su firma, el valor y la referencia. Volver del checkout no basta.'],
  ['Vive la experiencia', 'El proveedor recibe tu reserva en su panel. Después de la experiencia puedes dejar una reseña verificada.'],
];

export default async function HowItWorks() {
  const idioma = await getIdioma();
  const tr = traductor(idioma);
  const pasos = idioma === 'en' ? STEPS_EN : STEPS;
  return (
    <>
      <PageHeader eyebrow={tr('Paso a paso', 'Step by step')} title={tr('Cómo funciona TravelCol', 'How TravelCol works')} />
      <section className="container-tc max-w-3xl py-10">
        <ol className="space-y-6">
          {pasos.map(([t, d], i) => (
            <li key={t} className="card flex gap-5 p-6">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-naranja-500 text-xl font-bold text-tinta">{i + 1}</span>
              <div><h2 className="text-lg font-semibold text-selva-900">{t}</h2><p className="mt-1 text-pizarra">{d}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex gap-3"><Link href="/experiencias" className="btn-primary">{tr('Ver experiencias', 'See experiences')}</Link><Link href="/preguntas-frecuentes" className="btn-ghost">{tr('Preguntas frecuentes', 'FAQ')}</Link></div>
      </section>
    </>
  );
}
