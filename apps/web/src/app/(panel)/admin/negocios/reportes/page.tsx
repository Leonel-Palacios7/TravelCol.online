import Link from 'next/link';
import { REPORT_REASON_LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { AdminReportRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';

import { getT, getIdioma } from '@/lib/i18n/server';
/** Reportes de usuarios sobre negocios: revisar, actuar (desde Negocios) y responder al usuario. */
export default async function AdminReportesNegociosPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  await requireSession('/admin/negocios/reportes', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status === 'RESOLVED' || sp.status === 'DISMISSED' ? sp.status : 'OPEN';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<AdminReportRow>>(`/admin/business-reports?status=${status}&page=${page}`);

  return (
    <>
      <PanelTitle title={t('Reportes de negocios')}>
        {t('Lo que los usuarios reportan de los comercios. Si se confirma, actúa desde Negocios (suspender) o Verificación (quitar sello) y cierra el reporte con una nota: el usuario la recibe en sus notificaciones.')}
      </PanelTitle>
      <StatusTabs basePath="/admin/negocios/reportes" current={status === 'OPEN' ? '' : status} options={[{ label: 'Abiertos' }, { value: 'RESOLVED', label: 'Resueltos' }, { value: 'DISMISSED', label: 'Descartados' }]} />
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map((r) => (
            <li key={r.id} className="card p-5" data-testid="reporte">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/negocios/${r.business.slug}`} className="font-semibold text-selva-900 hover:underline">{r.business.name}</Link>
                {r.business.verified && <SelloVerificado />}
                {r.business.openReports > 1 && <span className="rounded-full bg-coral-100 px-2 py-0.5 text-xs font-semibold text-coral-600">{r.business.openReports} reportes abiertos</span>}
                <span className="ml-auto text-xs text-pizarra">{formatDate(r.createdAt, idioma)}</span>
              </div>
              <p className="mt-2 text-sm font-semibold">{REPORT_REASON_LABELS[r.reason as keyof typeof REPORT_REASON_LABELS] ?? r.reason}</p>
              <p className="mt-1 text-sm whitespace-pre-line">{r.details}</p>
              <p className="mt-2 text-xs text-pizarra">{t('Reportado por')} {r.reporter.fullName} ({r.reporter.email})</p>
              {r.resolutionNote && <p className="mt-2 rounded-lg bg-arena p-2 text-xs">Respuesta: {r.resolutionNote}</p>}
              {r.status === 'OPEN' && (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <ActionDialog label={t('Descartar')} variant="ghost" title={t('Descartar reporte')} description={t('No se encontró un problema. Explica brevemente al usuario.')} endpoint={`/admin/business-reports/${r.id}`} method="PATCH" fixed={{ status: 'DISMISSED' }} fields={[{ name: 'note', label: 'Respuesta al usuario', type: 'textarea', required: true }]} submitLabel={t('Descartar')} />
                  <ActionDialog label={t('Marcar resuelto')} variant="primary" title={t('Resolver reporte')} description={t('Cuenta al usuario qué se hizo.')} endpoint={`/admin/business-reports/${r.id}`} method="PATCH" fixed={{ status: 'RESOLVED' }} fields={[{ name: 'note', label: 'Respuesta al usuario', type: 'textarea', required: true }]} submitLabel={t('Resolver')} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={status === 'OPEN' ? t('No hay reportes abiertos') : t('No hay reportes en este estado')} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/reportes" params={{ status: status === 'OPEN' ? undefined : status }} />
    </>
  );
}
