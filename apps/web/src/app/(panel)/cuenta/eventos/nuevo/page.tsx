import type { Metadata } from 'next';
import Link from 'next/link';
import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EventForm } from '@/components/eventos/EventForm';

export const metadata: Metadata = { title: 'Publicar un evento', robots: { index: false } };

export default async function NuevoEventoPage() {
  const user = await requireSession('/cuenta/eventos/nuevo');
  return (
    <>
      <PanelTitle title="Publicar un evento" actions={<Link href="/cuenta/eventos" className="btn-ghost">Mis eventos</Link>}>
        Fiestas, conciertos, ferias y planes especiales en Villeta, Sasaima o La Vega. Es gratis y lo revisamos antes de publicarlo.
      </PanelTitle>
      <div className="max-w-3xl">
        <EventForm prellenado={{ organizerName: user.fullName, organizerWhatsapp: user.phone ?? undefined, organizerEmail: user.email }} />
      </div>
    </>
  );
}
