import Link from 'next/link';
import { EVENT_CATEGORY_LABELS, type EventStatus } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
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
  const tr = await getTr();
  const status = (await searchParams).status;
  const data = await apiGet<{ items: Row[]; total: number }>(`/admin/events${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  return (
    <>
      <PanelTitle title={tr("Eventos", "Events")}>
        {tr("Revisa que el evento sea real, que el lugar y la fecha tengan sentido y que el contacto sea del organizador. Rechaza con un motivo claro: el autor lo verá.", "Check that the event is real, that the venue and date make sense and that the contact belongs to the organizer. Reject with a clear reason: the author will see it.")}
      </PanelTitle>
      <StatusTabs
        basePath="/admin/eventos"
        current={status}
        options={[{ label: tr("Todos", "All") }, { value: 'PENDING', label: tr("En revisión", "In review") }, { value: 'PUBLISHED', label: tr("Publicados", "Published") }, { value: 'REJECTED', label: tr("Rechazados", "Rejected") }, { value: 'CANCELLED', label: tr("Cancelados", "Cancelled") }]}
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
                <p className="text-sm text-pizarra">{EVENT_CATEGORY_LABELS[e.category]} · {e.destination.name} · {cuandoEvento(e, tr.idioma)}</p>
                <p className="text-sm text-pizarra">{e.venue}{e.address ? `, ${e.address}` : ''}{e.priceText ? ` · ${e.priceText}` : ''}</p>
                <p className="line-clamp-3 text-sm">{e.description}</p>
                <p className="text-xs text-pizarra">
                  {tr("Organiza", "Organized by")} {e.organizerName} {tr("· WhatsApp", "· WhatsApp")} {e.organizerWhatsapp}{e.organizerEmail ? ` · ${e.organizerEmail}` : ''}
                  {e.externalUrl && <> · <a href={e.externalUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">{tr("enlace", "link")}</a></>}
                </p>
                <p className="text-xs text-pizarra">{tr("Enviado por", "Sent by")} {e.submittedBy.fullName} ({e.submittedBy.email}{tr(") el", ") on")} {formatDate(e.createdAt, tr.idioma)}</p>
                {e.rejectReason && <p className="text-xs text-coral-600">{tr("Motivo:", "Reason:")} {e.rejectReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={e.status} kind="event" />
                {e.status !== 'PUBLISHED' && e.status !== 'CANCELLED' && (
                  <ActionDialog label={tr("Publicar", "Publish")} variant="primary" title={tr("Publicar evento", "Publish event")} description={tr("Se mostrará en /eventos y se avisará al autor.", "It will show on /eventos and the author will be notified.")} endpoint={`/admin/events/${e.id}/publish`} submitLabel={tr("Publicar", "Publish")} />
                )}
                {e.status === 'PENDING' && (
                  <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={tr("Rechazar evento", "Reject event")} endpoint={`/admin/events/${e.id}/reject`} fields={[{ name: 'reason', label: tr("Motivo (lo verá el autor)", "Reason (the author will see it)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                )}
                {e.status === 'PUBLISHED' && (
                  <ActionDialog label={tr("Retirar", "Withdraw")} variant="danger" title={tr("Retirar evento publicado", "Withdraw published event")} description={tr("Deja de mostrarse y se avisa al autor.", "It stops showing and the author is notified.")} endpoint={`/admin/events/${e.id}/cancel`} submitLabel={tr("Retirar", "Withdraw")} />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay eventos en esta vista", "No events in this view")} />
      )}
    </>
  );
}
