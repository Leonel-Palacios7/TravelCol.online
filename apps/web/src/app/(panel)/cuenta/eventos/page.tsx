import type { Metadata } from 'next';
import Link from 'next/link';
import { type EventStatus } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { cuandoEvento } from '@/components/eventos/util';

export const metadata: Metadata = { title: 'Mis eventos', robots: { index: false } };

interface Row { id: string; slug: string; title: string; status: EventStatus; rejectReason: string | null; startsAt: string; endsAt: string | null; destination: { name: string } }

export default async function MisEventosPage() {
  await requireSession('/cuenta/eventos');
  const rows = await apiGet<Row[]>('/me/events');
  return (
    <>
      <PanelTitle title="Mis eventos" actions={<Link href="/cuenta/eventos/nuevo" className="btn-primary" data-testid="nuevo-evento">Publicar un evento</Link>}>
        Los eventos que enviaste. Cada uno pasa por revisión antes de aparecer en la página de Eventos.
      </PanelTitle>
      {rows.length ? (
        <ul className="space-y-3" data-testid="mis-eventos">
          {rows.map((e) => (
            <li key={e.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl">
                <p className="font-semibold text-selva-900">
                  {e.status === 'PUBLISHED' ? <Link href={`/eventos/${e.slug}`} className="hover:text-naranja-700 hover:underline">{e.title}</Link> : e.title}
                </p>
                <p className="text-sm text-pizarra">{e.destination.name} · {cuandoEvento(e)}</p>
                {e.status === 'REJECTED' && e.rejectReason && <p className="mt-1 text-sm text-coral-600">Motivo: {e.rejectReason}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={e.status} kind="event" />
                {(e.status === 'PENDING' || e.status === 'PUBLISHED') && (
                  <ActionDialog label="Cancelar" variant="danger" title="Cancelar el evento" description="Deja de mostrarse en TravelCol. Esta acción no se puede deshacer; si cambias de idea, envíalo de nuevo." endpoint={`/me/events/${e.id}/cancel`} submitLabel="Cancelar evento" />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aún no has publicado eventos" action={<Link href="/cuenta/eventos/nuevo" className="btn-primary">Publicar un evento</Link>}>Comparte una fiesta, un concierto o una feria de tu municipio.</EmptyState>
      )}
    </>
  );
}
