import Link from 'next/link';
import { REPORT_REASON_LABELS, REPORT_REASON_LABELS_EN } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { AdminReportRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';

/** Reportes de usuarios sobre negocios: revisar, actuar (desde Negocios) y responder al usuario. */
export default async function AdminReportesNegociosPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const tr = await getTr();
  await requireSession('/admin/negocios/reportes', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status === 'RESOLVED' || sp.status === 'DISMISSED' ? sp.status : 'OPEN';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<AdminReportRow>>(`/admin/business-reports?status=${status}&page=${page}`);

  return (
    <>
      <PanelTitle title={tr("Reportes de negocios", "Business reports")}>
        {tr("Lo que los usuarios reportan de los comercios. Si se confirma, actúa desde Negocios (suspender) o Verificación (quitar sello) y cierra el reporte con una nota: el usuario la recibe en sus notificaciones.", "What users report about businesses. If confirmed, act from Businesses (suspend) or Verification (remove badge) and close the report with a note: the user receives it in their notifications.")}
      </PanelTitle>
      <StatusTabs basePath="/admin/negocios/reportes" current={status === 'OPEN' ? '' : status} options={[{ label: tr("Abiertos", "Open") }, { value: 'RESOLVED', label: tr("Resueltos", "Resolved") }, { value: 'DISMISSED', label: tr("Descartados", "Dismissed") }]} />
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map((r) => (
            <li key={r.id} className="card p-5" data-testid="reporte">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/negocios/${r.business.slug}`} className="font-semibold text-selva-900 hover:underline">{r.business.name}</Link>
                {r.business.verified && <SelloVerificado />}
                {r.business.openReports > 1 && <span className="rounded-full bg-coral-100 px-2 py-0.5 text-xs font-semibold text-coral-600">{r.business.openReports} {tr("reportes abiertos", "open reports")}</span>}
                <span className="ml-auto text-xs text-pizarra">{formatDate(r.createdAt, tr.idioma)}</span>
              </div>
              <p className="mt-2 text-sm font-semibold">{(tr.idioma === 'en' ? REPORT_REASON_LABELS_EN : REPORT_REASON_LABELS)[r.reason as keyof typeof REPORT_REASON_LABELS] ?? r.reason}</p>
              <p className="mt-1 text-sm whitespace-pre-line">{r.details}</p>
              <p className="mt-2 text-xs text-pizarra">{tr("Reportado por", "Reported by")} {r.reporter.fullName} ({r.reporter.email})</p>
              {r.resolutionNote && <p className="mt-2 rounded-lg bg-arena p-2 text-xs">{tr("Respuesta:", "Reply:")} {r.resolutionNote}</p>}
              {r.status === 'OPEN' && (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <ActionDialog label={tr("Descartar", "Dismiss")} variant="ghost" title={tr("Descartar reporte", "Dismiss report")} description={tr("No se encontró un problema. Explica brevemente al usuario.", "No problem was found. Briefly explain to the user.")} endpoint={`/admin/business-reports/${r.id}`} method="PATCH" fixed={{ status: 'DISMISSED' }} fields={[{ name: 'note', label: tr("Respuesta al usuario", "Reply to the user"), type: 'textarea', required: true }]} submitLabel={tr("Descartar", "Dismiss")} />
                  <ActionDialog label={tr("Marcar resuelto", "Mark resolved")} variant="primary" title={tr("Resolver reporte", "Resolve report")} description={tr("Cuenta al usuario qué se hizo.", "Tell the user what was done.")} endpoint={`/admin/business-reports/${r.id}`} method="PATCH" fixed={{ status: 'RESOLVED' }} fields={[{ name: 'note', label: tr("Respuesta al usuario", "Reply to the user"), type: 'textarea', required: true }]} submitLabel="Resolver" />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={status === 'OPEN' ? 'No hay reportes abiertos' : tr("No hay reportes en este estado", "No reports with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/reportes" params={{ status: status === 'OPEN' ? undefined : status }} />
    </>
  );
}
