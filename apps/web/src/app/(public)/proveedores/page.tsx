import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CalendarRange, LineChart, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { getSession } from '@/lib/session';

import { getT } from '@/lib/i18n/server';
export const metadata: Metadata = { title: 'Para proveedores', description: 'Publica tus experiencias turísticas en TravelCol.online.' };

const ITEMS = [
  { icon: CalendarRange, t: 'Tu calendario y tus cupos', d: 'Define fechas, horarios y capacidad. El sistema evita la sobreventa automáticamente.' },
  { icon: Wallet, t: 'Cobro con Wompi', d: 'El turista paga en línea. Ves en tu panel el valor bruto, la comisión y tu saldo por liquidar.' },
  { icon: LineChart, t: 'Panel de ventas', d: 'Reservas próximas, ventas del mes y liquidaciones con su referencia de pago.' },
  { icon: BadgeCheck, t: 'Confianza verificada', d: 'Tu RNT verificado aparece en tu perfil y en tus experiencias.' },
];

export default async function ProvidersLanding() {
  const t = await getT();
  const user = await getSession();
  return (
    <>
      <PageHeader eyebrow={t('Crece con nosotros')} title={t('Publica tus experiencias en TravelCol')}>
        {t('Para operadores, guías, fincas y negocios turísticos de Villeta, Sasaima, La Vega y sus alrededores.')}
      </PageHeader>
      <section className="container-tc grid gap-6 py-12 sm:grid-cols-2">
        {ITEMS.map((i) => (
          <div key={i.t} className="card flex gap-4 p-6">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-miel-100"><i.icon className="h-6 w-6 text-selva-800" aria-hidden /></span>
            <div><h2 className="font-semibold text-selva-900">{t(i.t)}</h2><p className="mt-1 text-sm text-pizarra">{t(i.d)}</p></div>
          </div>
        ))}
      </section>
      <section className="container-tc">
        <div className="rounded-3xl bg-miel-400 p-8 sm:p-10">
          <h2 className="text-2xl font-bold text-selva-950">{t('Requisitos para publicar')}</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-selva-950/90">
            <li>{t('Cuenta en TravelCol con correo verificado.')}</li>
            <li>{t('NIT o cédula, y Registro Nacional de Turismo (RNT) vigente cuando aplique a tu actividad.')}</li>
            <li>{t('Documentos de soporte (RUT, cámara de comercio, pólizas si aplican).')}</li>
            <li>{t('Aceptar las')} <Link className="underline" href="/legal/proveedores">{t('condiciones para proveedores')}</Link>{t(', incluida la comisión por reserva.')}</li>
          </ul>
          <div className="mt-6">
            {user ? (
              <Link href="/cuenta/ser-proveedor" className="btn-primary px-6 py-3">{t('Enviar mi solicitud')}</Link>
            ) : (
              <Link href="/registro?next=/cuenta/ser-proveedor" className="btn-primary px-6 py-3">{t('Crear cuenta y postularme')}</Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
