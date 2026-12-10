import { LABELS, type PqrType } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { formatDateTime } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

import { getT, getIdioma } from '@/lib/i18n/server';
interface Row { id: string; radicado: string; fullName: string; email: string; type: string; subject: string; message: string; status: string; response: string | null; closedAt: string | null; createdAt: string }

export default async function PqrPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const status = (await searchParams).status ?? 'OPEN';
  const rows = await apiGet<Row[]>(`/admin/tickets?status=${encodeURIComponent(status)}`);
  return (
    <>
      <PanelTitle title={t('Peticiones, quejas y reclamos')}>{t('Cada solicitud tiene un radicado. Verifica los plazos legales de respuesta aplicables con el área jurídica.')}</PanelTitle>
      <StatusTabs basePath="/admin/pqr" current={status} options={[{ value: 'OPEN', label: 'Abiertas' }, { value: 'IN_PROGRESS', label: 'En gestión' }, { value: 'CLOSED', label: 'Cerradas' }]} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((tk) => (
            <article key={tk.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-pizarra">{tk.radicado} · {LABELS.pqrType[tk.type as PqrType] ?? tk.type}</p>
                  <p className="font-semibold text-selva-900">{tk.subject}</p>
                  <p className="text-sm text-pizarra">{tk.fullName} · {tk.email} · {formatDateTime(tk.createdAt, idioma)}</p>
                </div>
                <StatusBadge status={tk.status} />
              </div>
              <p className="mt-3 text-sm whitespace-pre-line">{tk.message}</p>
              {tk.response && <p className="mt-3 rounded-xl bg-selva-50 p-3 text-sm"><strong>Respuesta:</strong> {tk.response}</p>}
              {tk.status !== 'CLOSED' && (
                <div className="mt-4 flex gap-2 border-t border-selva-900/10 pt-4">
                  {tk.status === 'OPEN' && <ActionDialog label={t('Tomar caso')} title={t('Marcar en gestión')} endpoint={`/admin/tickets/${tk.id}`} method="PATCH" fixed={{ status: 'IN_PROGRESS' }} submitLabel={t('Confirmar')} />}
                  <ActionDialog label={t('Responder y cerrar')} variant="primary" title={t('Responder {p0}', { p0: tk.radicado })} description={t('La respuesta se envía al correo del solicitante.')} endpoint={`/admin/tickets/${tk.id}`} method="PATCH" fixed={{ status: 'CLOSED' }} fields={[{ name: 'response', label: 'Respuesta', type: 'textarea', required: true }]} submitLabel={t('Enviar y cerrar')} />
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={t('No hay solicitudes en este estado')} />
      )}
    </>
  );
}
