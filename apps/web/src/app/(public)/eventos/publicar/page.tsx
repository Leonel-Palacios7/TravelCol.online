import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Eye, MessageCircle, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormularioEvento } from '@/components/eventos/FormularioEvento';
import { apiGetOrNull } from '@/lib/api-server';
import { getSession } from '@/lib/session';
import { getT } from '@/lib/i18n/server';
import type { DestinationRow } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Publica tu evento',
  description: 'Publica gratis tu fiesta, concierto, feria o plan en Villeta, Sasaima o La Vega. Lo revisamos y aparece en el calendario de eventos.',
  alternates: { canonical: '/eventos/publicar' },
};

export default async function PublicarEventoPage() {
  const t = await getT();
  const [destinos, user] = await Promise.all([apiGetOrNull<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }), getSession()]);
  const pasos = [
    { Icon: CheckCircle2, titulo: t('Cuéntanos del evento'), texto: t('Fecha, lugar, qué incluye y cómo contactarte.') },
    { Icon: ShieldCheck, titulo: t('Lo revisamos'), texto: t('En un día hábil verificamos que la información sea clara y segura.') },
    { Icon: Eye, titulo: t('Sale publicado'), texto: t('Aparece en Eventos con mapa, y te avisamos por correo.') },
    { Icon: MessageCircle, titulo: t('Te escriben'), texto: t('Los interesados te contactan directo por WhatsApp.') },
  ];
  return (
    <>
      <PageHeader eyebrow={t('Eventos')} title={t('Publica tu evento')}>
        {t('Gratis para fiestas, conciertos, ferias y planes en Villeta, Sasaima y La Vega.')}
      </PageHeader>
      <section className="container-tc grid gap-10 py-12 lg:grid-cols-[1.5fr_1fr]">
        <FormularioEvento destinos={(destinos ?? []).map((d) => ({ slug: d.slug, name: d.name }))} nombre={user?.fullName} correo={user?.email} />
        <aside className="space-y-4">
          <h2 className="text-lg font-bold text-selva-900">{t('Cómo funciona')}</h2>
          <ol className="space-y-3">
            {pasos.map(({ Icon, titulo, texto }, i) => (
              <li key={titulo} className="flex gap-3 rounded-2xl bg-white p-4 shadow-tarjeta ring-1 ring-naranja-100">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-naranja-50 text-naranja-600"><Icon className="h-5 w-5" aria-hidden /></span>
                <div><p className="font-semibold text-selva-900">{i + 1}. {titulo}</p><p className="text-sm text-pizarra">{texto}</p></div>
              </li>
            ))}
          </ol>
          <p className="text-xs text-pizarra">{t('No publicamos eventos con venta de licor a menores, rifas no autorizadas ni actividades que pongan en riesgo a los asistentes. Al publicar aceptas los')} <Link href="/legal/terminos" className="underline">{t('términos y condiciones')}</Link>.</p>
        </aside>
      </section>
    </>
  );
}
