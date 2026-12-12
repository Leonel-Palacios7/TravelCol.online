import type { Metadata } from 'next';
import { par } from '@/lib/i18n/idioma';
import { getTr } from '@/lib/i18n/server';
import Link from 'next/link';
import { BadgeCheck, CalendarRange, LineChart, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Para proveedores', description: 'Publica tus experiencias turísticas en TravelCol.online.' };

const ITEMS = [
  { icon: CalendarRange, t: par('Tu calendario y tus cupos', 'Your calendar and capacity'), d: par('Define fechas, horarios y capacidad. El sistema evita la sobreventa automáticamente.', 'Set dates, times and capacity. The system prevents overbooking automatically.') },
  { icon: Wallet, t: par('Cobro con Wompi', 'Payments with Wompi'), d: par('El turista paga en línea. Ves en tu panel el valor bruto, la comisión y tu saldo por liquidar.', 'The traveler pays online. Your dashboard shows the gross amount, the commission and your pending balance.') },
  { icon: LineChart, t: par('Panel de ventas', 'Sales dashboard'), d: par('Reservas próximas, ventas del mes y liquidaciones con su referencia de pago.', 'Upcoming bookings, monthly sales and payouts with their payment reference.') },
  { icon: BadgeCheck, t: par('Confianza verificada', 'Verified trust'), d: par('Tu RNT verificado aparece en tu perfil y en tus experiencias.', 'Your verified RNT appears on your profile and your experiences.') },
];

export default async function ProvidersLanding() {
  const user = await getSession();
  const tr = await getTr();
  return (
    <>
      <PageHeader eyebrow={tr("Crece con nosotros", "Grow with us")} title={tr("Publica tus experiencias en TravelCol", "List your experiences on TravelCol")}>
        {tr("Para operadores, guías, fincas y negocios turísticos de Villeta, Sasaima, La Vega y sus alrededores.", "For tour operators, guides, country estates and tourism businesses in Villeta, Sasaima, La Vega and the surrounding area.")}
      </PageHeader>
      <section className="container-tc grid gap-6 py-12 sm:grid-cols-2">
        {ITEMS.map((i) => (
          <div key={i.t[0]} className="card flex gap-4 p-6">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-miel-100"><i.icon className="h-6 w-6 text-selva-800" aria-hidden /></span>
            <div className="min-w-0"><h2 className="font-semibold text-selva-900">{tr(i.t)}</h2><p className="mt-1 text-sm text-pizarra">{tr(i.d)}</p></div>
          </div>
        ))}
      </section>
      <section className="container-tc">
        <div className="rounded-3xl bg-miel-400 p-8 sm:p-10">
          <h2 className="text-2xl font-bold text-selva-950">{tr("Requisitos para publicar", "Requirements to publish")}</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-selva-950/90">
            <li>{tr("Cuenta en TravelCol con correo verificado.", "A TravelCol account with a verified email.")}</li>
            <li>{tr("NIT o cédula, y Registro Nacional de Turismo (RNT) vigente cuando aplique a tu actividad.", "Tax ID (NIT) or national ID, and a valid National Tourism Registry (RNT) when it applies to your activity.")}</li>
            <li>{tr("Documentos de soporte (RUT, cámara de comercio, pólizas si aplican).", "Supporting documents (RUT, chamber of commerce, insurance policies if applicable).")}</li>
            <li>{tr('Aceptar las ', 'Accept the ')}<Link className="underline" href="/legal/proveedores">{tr("condiciones para proveedores", "provider terms")}</Link>{tr(', incluida la comisión por reserva.', ', including the per-booking commission.')}</li>
          </ul>
          <div className="mt-6">
            {user ? (
              <Link href="/cuenta/ser-proveedor" className="btn-primary px-6 py-3">{tr("Enviar mi solicitud", "Send my application")}</Link>
            ) : (
              <Link href="/registro?next=/cuenta/ser-proveedor" className="btn-primary px-6 py-3">{tr("Crear cuenta y postularme", "Create an account and apply")}</Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
