import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ClipboardList, Handshake, Receipt } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import type { AgencyServiceRow } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { IconoAgencia } from '@/components/agencia/IconoAgencia';

export const metadata: Metadata = {
  title: 'Agencia digital para negocios',
  description: 'Fotos profesionales, redes sociales, página web, perfil de Google Maps y logo para negocios de Villeta, Sasaima y La Vega. Pides y te cotizamos sin costo.',
  alternates: { canonical: '/agencia-digital' },
};

export default async function AgenciaDigitalPage() {
  const tr = await getTr();
  const servicios = await apiGet<AgencyServiceRow[]>('/agency/services', { auth: false, revalidate: 300 }).catch(() => []);
  const pasos = [
    { icon: ClipboardList, t: tr('1. Pides desde tu panel', '1. Request from your dashboard'), d: tr('Eliges el servicio y nos cuentas qué necesitas. No tiene costo.', 'Pick the service and tell us what you need. It’s free.') },
    { icon: Receipt, t: tr('2. Te cotizamos', '2. We quote'), d: tr('Recibes el valor y lo que incluye, con plazos claros.', 'You get the price and what’s included, with clear timing.') },
    { icon: Handshake, t: tr('3. Pagas y empezamos', '3. You pay and we start'), d: tr('Registramos tu pago y te avisamos en cada paso hasta la entrega.', 'We record your payment and keep you posted until delivery.') },
  ];
  return (
    <>
      <PageHeader eyebrow={tr('Para negocios', 'For businesses')} title={tr('Agencia digital TravelCol', 'TravelCol digital agency')}>
        {tr('Todo lo que tu negocio necesita para verse bien en internet, hecho por un equipo que conoce el turismo de la región.', 'Everything your business needs to look great online, by a team that knows tourism in the region.')}
      </PageHeader>
      <section className="container-tc py-12">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="servicios-agencia">
          {servicios.map((s) => (
            <article key={s.slug} className="card flex flex-col p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-naranja-50"><IconoAgencia icon={s.icon} className="h-6 w-6 text-naranja-600" /></span>
              <h2 className="mt-4 text-lg font-semibold text-selva-900">{tr(s.name, s.nameEn ?? s.name)}</h2>
              <p className="mt-1 text-sm text-pizarra">{tr(s.description, s.descriptionEn ?? s.description)}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {(tr.idioma === 'en' && s.includesEn.length ? s.includesEn : s.includes).map((i) => (
                  <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{i}</li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-semibold text-pizarra">{tr('Precio según cotización', 'Price on quote')}</p>
              <Link href={`/cuenta/agencia?servicio=${s.slug}`} className="btn-primary mt-3">{tr('Pedir cotización', 'Request a quote')}</Link>
            </article>
          ))}
        </div>
        <h2 className="mt-14 text-2xl font-bold text-selva-900">{tr('Cómo funciona', 'How it works')}</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {pasos.map(({ icon: Icon, t, d }) => (
            <li key={t} className="card flex gap-3 p-5">
              <Icon className="h-6 w-6 shrink-0 text-naranja-600" aria-hidden />
              <span><span className="block font-semibold text-selva-900">{t}</span><span className="text-sm text-pizarra">{d}</span></span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
