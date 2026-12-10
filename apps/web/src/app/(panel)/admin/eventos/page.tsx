import Link from 'next/link';
import { EVENT_CATEGORY_LABELS, type EventStatus } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { formatDate } from '@/lib/format';
import type { EventPublic } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { cuandoEvento } from '@/components/eventos/util';

type Row = EventPublic & { status: EventStatus; rejectReason: string | null; createdAt: string; submittedBy: { fullName: string; email: string } };

export default async function AdminEventosPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status;
  const data = await apiGet<{ items: Row[]; total: number }>(`/admin/events${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  return (
    <>
      <PanelTitle title="Eventos">
        Revisa que el evento sea real, que el lugar y la fecha tengan sentido y que el contacto sea del organizador. Rechaza con un motivo claro: el autor lo verá.
      </PanelTitle>
      <StatusTabs
        basePath="/admin/eventos"
        current={status}
        options={[{ label: 'Todos' }, { value: 'PENDING', label: 'En revisión' }, { value: 'PUBLISHED', label: 'Publicados' }, { value: 'REJECTED', label: 'Rechazados' }, { value: 'CANCELLED', label: 'Cancelados' }]}
      />
      {data.items.length ? (
        <div className="space-y-3" data-testid="admin-eventos">
          {data.items.map((e) => (
            <article key={e.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl space-y-1">
                <p className="font-semibold text-selva-900">
                  {e.status === 'PUBLISHED' ? <Link href={`/eventos/${e.slug}`} className="hover:underline">{e.title}</Link> : e.title}
                  {e.isDemo && <span className="ml-2 chip">Demo</span>}
                </p>
                <p className="text-sm text-pizarra">{EVENT_CATEGORY_LABELS[e.category]} · {e.destination.name} · {cuandoEvento(e)}</p>
                <p className="text-sm text-pizarra">{e.venue}{e.address ? `, ${e.address}` : ''}{e.priceText ? ` · ${e.priceText}` : ''}</p>
                <p className="line-clamp-3 text-sm">{e.description}</p>
                <p className="text-xs text-pizarra">
                  Organiza {e.organizerName} · WhatsApp {e.organizerWhatsapp}{e.organizerEmail ? ` · ${e.organizerEmail}` : ''}
                  {e.externalUrl && <> · <a href={e.externalUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">enlace</a></>}
                </p>
                <p className="text-xs text-pizarra">Enviado por {e.submittedBy.fullName} ({e.submittedBy.email}) el {formatDate(e.createdAt)}</p>
                {e.rejectReason && <p className="text-xs text-coral-600">Motivo: {e.rejectReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={e.status} kind="event" />
                {e.status !== 'PUBLISHED' && e.status !== 'CANCELLED' && (
                  <ActionDialog label="Publicar" variant="primary" title="Publicar evento" description="Se mostrará en /eventos y se avisará al autor." endpoint={`/admin/events/${e.id}/publish`} submitLabel="Publicar" />
                )}
                {e.status === 'PENDING' && (
                  <ActionDialog label="Rechazar" variant="danger" title="Rechazar evento" endpoint={`/admin/events/${e.id}/reject`} fields={[{ name: 'reason', label: 'Motivo (lo verá el autor)', type: 'textarea', required: true }]} submitLabel="Rechazar" />
                )}
                {e.status === 'PUBLISHED' && (
                  <ActionDialog label="Retirar" variant="danger" title="Retirar evento publicado" description="Deja de mostrarse y se avisa al autor." endpoint={`/admin/events/${e.id}/cancel`} submitLabel="Retirar" />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No hay eventos en esta vista" />
      )}
    </>
  );
}
