import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, Package, ShieldCheck, Wallet } from 'lucide-react';
import type { Paginated, ServiceCardDto } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { PageHeader } from '@/components/ui/PageHeader';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { EmptyState } from '@/components/ui/EmptyState';

export const metadata: Metadata = {
  title: 'Paquetes turísticos',
  description: 'Planes completos en Villeta, Sasaima y La Vega: transporte, actividades y comida con un solo pago seguro.',
  alternates: { canonical: '/paquetes' },
};

export default async function PaquetesPage() {
  const tr = await getTr();
  const result = await apiGet<Paginated<ServiceCardDto>>('/services?category=paquetes-turisticos&pageSize=24', { auth: false, revalidate: 30 }).catch(() => null);
  const paquetes = result?.items ?? [];
  const ventajas = [
    { icon: Wallet, t: tr('Un solo pago', 'One payment'), d: tr('Pagas todo el plan en TravelCol con tarjeta, PSE, Nequi o Daviplata.', 'Pay for the whole plan on TravelCol by card, PSE, Nequi or Daviplata.') },
    { icon: ShieldCheck, t: tr('Operadores verificados', 'Verified operators'), d: tr('Solo publican prestadores con RNT verificado por el equipo de TravelCol.', 'Only providers with an RNT verified by the TravelCol team can publish.') },
    { icon: CalendarDays, t: tr('Fechas con cupo', 'Dates with spots'), d: tr('Eliges fecha y número de personas; el cupo se descuenta al confirmar el pago.', 'Choose a date and group size; spots are held once payment is confirmed.') },
  ];
  return (
    <>
      <PageHeader eyebrow={tr('Todo en uno', 'All in one')} title={tr('Paquetes turísticos', 'Tour packages')}>
        {tr('Planes completos armados por operadores locales: transporte, actividades y comida en un solo pago.', 'Complete plans put together by local operators: transport, activities and food in one payment.')}
      </PageHeader>
      <section className="container-tc py-12">
        <ul className="grid gap-4 sm:grid-cols-3">
          {ventajas.map(({ icon: Icon, t, d }) => (
            <li key={t} className="card flex gap-3 p-5">
              <Icon className="h-6 w-6 shrink-0 text-naranja-600" aria-hidden />
              <span><span className="block font-semibold text-selva-900">{t}</span><span className="text-sm text-pizarra">{d}</span></span>
            </li>
          ))}
        </ul>
        <h2 className="mt-12 text-2xl font-bold text-selva-900">{tr('Paquetes disponibles', 'Available packages')}</h2>
        {paquetes.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="lista-paquetes">
            {paquetes.map((s) => <ServiceCard key={s.id} service={s} />)}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState title={tr('Aún no hay paquetes publicados', 'No packages published yet')}>
              {tr('Mientras tanto, arma tu propio plan con experiencias sueltas y el planificador de viaje.', 'Meanwhile, build your own plan with individual experiences and the trip planner.')}
            </EmptyState>
          </div>
        )}
        <div className="card mt-12 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-pizarra"><strong className="text-selva-900">{tr('¿Eres operador turístico?', 'Are you a tour operator?')}</strong> {tr('Publica tu paquete como una experiencia en la categoría «Paquetes turísticos». La comisión es la misma que en las experiencias.', 'Publish your package as an experience in the “Tour packages” category. The commission is the same as for experiences.')}</p>
          <Link href="/proveedor/servicios/nueva" className="btn-primary shrink-0">{tr('Publicar un paquete', 'Publish a package')}</Link>
        </div>
      </section>
    </>
  );
}
