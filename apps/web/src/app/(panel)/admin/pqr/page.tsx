import { labelsFor, type PqrType } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { formatDateTime, formatFechaCivil } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row { id: string; radicado: string; fullName: string; email: string; type: string; subject: string; message: string; status: string; response: string | null; closedAt: string | null; createdAt: string; dueDate: string; overdue: boolean }

export default async function PqrPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const status = (await searchParams).status ?? 'OPEN';
  const rows = await apiGet<Row[]>(`/admin/tickets?status=${encodeURIComponent(status)}`);
  return (
    <>
      <PanelTitle title={tr("Peticiones, quejas y reclamos", "Requests, complaints and claims")}>{tr('Cada solicitud tiene un radicado. Ordenadas por fecha límite. Plazos en días hábiles de Colombia: 15 para peticiones, quejas y reclamos; 10 para consultas de datos personales.', 'Each request has a filing number. Sorted by deadline. Deadlines in Colombian business days: 15 for requests, complaints and claims; 10 for personal data inquiries.')}</PanelTitle>
      <StatusTabs basePath="/admin/pqr" current={status} options={[{ value: 'OPEN', label: tr("Abiertas", "Open") }, { value: 'IN_PROGRESS', label: tr("En gestión", "In progress") }, { value: 'CLOSED', label: tr("Cerradas", "Closed") }]} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((t) => (
            <article key={t.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-mono text-xs text-pizarra">{t.radicado} · {LBL.pqrType[t.type as PqrType] ?? t.type}</p>
                  <p className="font-semibold text-selva-900">{t.subject}</p>
                  <p className="text-sm text-pizarra">{t.fullName} · {t.email} · {formatDateTime(t.createdAt, tr.idioma)}</p>
                  {t.status !== 'CLOSED' && (
                    <p className={`mt-1 text-xs font-semibold ${t.overdue ? 'text-coral-600' : 'text-selva-700'}`} data-testid="pqr-vence">
                      {t.overdue ? tr('Vencida: debía responderse el ', 'Overdue: answer was due on ') : tr('Responder a más tardar el ', 'Answer by ')}{formatFechaCivil(t.dueDate, tr.idioma)}
                    </p>
                  )}
                </div>
                <StatusBadge status={t.status} />
              </div>
              <p className="mt-3 text-sm whitespace-pre-line">{t.message}</p>
              {t.response && <p className="mt-3 rounded-xl bg-selva-50 p-3 text-sm"><strong>{tr("Respuesta:", "Reply:")}</strong> {t.response}</p>}
              {t.status !== 'CLOSED' && (
                <div className="mt-4 flex gap-2 border-t border-selva-900/10 pt-4">
                  {t.status === 'OPEN' && <ActionDialog label={tr("Tomar caso", "Take case")} title={tr("Marcar en gestión", "Mark in progress")} endpoint={`/admin/tickets/${t.id}`} method="PATCH" fixed={{ status: 'IN_PROGRESS' }} submitLabel="Confirmar" />}
                  <ActionDialog label={tr("Responder y cerrar", "Reply and close")} variant="primary" title={`Responder ${t.radicado}`} description={tr("La respuesta se envía al correo del solicitante.", "The reply is sent to the requester’s email.")} endpoint={`/admin/tickets/${t.id}`} method="PATCH" fixed={{ status: 'CLOSED' }} fields={[{ name: 'response', label: tr("Respuesta", "Reply"), type: 'textarea', required: true }]} submitLabel="Enviar y cerrar" />
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay solicitudes en este estado", "No requests with this status")} />
      )}
    </>
  );
}
