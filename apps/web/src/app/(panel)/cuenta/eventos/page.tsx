import type { Metadata } from 'next';
import Link from 'next/link';
import { getTr } from '@/lib/i18n/server';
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
  const tr = await getTr();
  await requireSession('/cuenta/eventos');
  const rows = await apiGet<Row[]>('/me/events');
  return (
    <>
      <PanelTitle title={tr("Mis eventos", "My events")} actions={<Link href="/cuenta/eventos/nuevo" className="btn-primary" data-testid="nuevo-evento">{tr("Publicar un evento", "Publish an event")}</Link>}>
        {tr("Los eventos que enviaste. Cada uno pasa por revisión antes de aparecer en la página de Eventos.", "The events you sent. Each one is reviewed before it appears on the Events page.")}
      </PanelTitle>
      {rows.length ? (
        <ul className="space-y-3" data-testid="mis-eventos">
          {rows.map((e) => (
            <li key={e.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl">
                <p className="font-semibold text-selva-900">
                  {e.status === 'PUBLISHED' ? <Link href={`/eventos/${e.slug}`} className="hover:text-naranja-700 hover:underline">{e.title}</Link> : e.title}
                </p>
                <p className="text-sm text-pizarra">{e.destination.name} · {cuandoEvento(e, tr.idioma)}</p>
                {e.status === 'REJECTED' && e.rejectReason && <p className="mt-1 text-sm text-coral-600">{tr("Motivo:", "Reason:")} {e.rejectReason}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={e.status} kind="event" />
                {(e.status === 'PENDING' || e.status === 'PUBLISHED') && (
                  <ActionDialog label={tr("Cancelar", "Cancel")} variant="danger" title={tr("Cancelar el evento", "Cancel the event")} description={tr("Deja de mostrarse en TravelCol. Esta acción no se puede deshacer; si cambias de idea, envíalo de nuevo.", "It will no longer appear on TravelCol. This can’t be undone; if you change your mind, send it again.")} endpoint={`/me/events/${e.id}/cancel`} submitLabel="Cancelar evento" />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={tr("Aún no has publicado eventos", "You haven’t published any events yet")} action={<Link href="/cuenta/eventos/nuevo" className="btn-primary">{tr("Publicar un evento", "Publish an event")}</Link>}>{tr("Comparte una fiesta, un concierto o una feria de tu municipio.", "Share a festival, a concert or a fair in your town.")}</EmptyState>
      )}
    </>
  );
}
