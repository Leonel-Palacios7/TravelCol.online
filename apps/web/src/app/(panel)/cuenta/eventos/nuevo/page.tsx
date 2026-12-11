import type { Metadata } from 'next';
import Link from 'next/link';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EventForm } from '@/components/eventos/EventForm';
import { apiGetOrNull } from '@/lib/api-server';

export const metadata: Metadata = { title: 'Publicar un evento', robots: { index: false } };

export default async function NuevoEventoPage() {
  const tr = await getTr();
  const user = await requireSession('/cuenta/eventos/nuevo');
  // Si el usuario es proveedor, puede vender entradas con una de sus experiencias publicadas (misma comisión).
  const servicios = user.role === 'PROVIDER'
    ? ((await apiGetOrNull<{ slug: string; title: string; status: string; priceCop: number }[]>('/provider/services')) ?? []).filter((s) => s.status === 'PUBLISHED')
    : [];
  return (
    <>
      <PanelTitle title={tr("Publicar un evento", "Publish an event")} actions={<Link href="/cuenta/eventos" className="btn-ghost">{tr("Mis eventos", "My events")}</Link>}>
        {tr("Fiestas, conciertos, ferias y planes especiales en Villeta, Sasaima o La Vega. Es gratis y lo revisamos antes de publicarlo.", "Festivals, concerts, fairs and special plans in Villeta, Sasaima or La Vega. It’s free and we review it before publishing.")}
      </PanelTitle>
      <div className="max-w-3xl">
        <EventForm prellenado={{ organizerName: user.fullName, organizerWhatsapp: user.phone ?? undefined, organizerEmail: user.email }} servicios={servicios.map(({ slug, title, priceCop }) => ({ slug, title, priceCop }))} />
      </div>
    </>
  );
}
