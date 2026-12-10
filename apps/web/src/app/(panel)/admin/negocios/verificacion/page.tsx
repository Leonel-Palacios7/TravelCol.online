import Link from 'next/link';
import { VERIFICATION_DOC_LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate, formatPhone } from '@/lib/format';
import type { AdminVerificationRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';

import { getT, getIdioma } from '@/lib/i18n/server';
/** Cola de verificación de negocios: revisar RUT, Cámara de Comercio o RNT y otorgar el sello. */
export default async function AdminVerificacionPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const user = await requireSession('/admin/negocios/verificacion', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status === 'VERIFIED' || sp.status === 'REJECTED' ? sp.status : 'PENDING';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<AdminVerificationRow>>(`/admin/business-verifications?status=${status}&page=${page}`);

  return (
    <>
      <PanelTitle title={t('Verificación de negocios')}>
        {t('Compara el documento con la ficha: nombre o razón social, NIT o cédula del dueño, municipio y vigencia. Al aprobar, el negocio muestra el sello «Verificado». Cada descarga queda en la auditoría.')}
      </PanelTitle>
      <StatusTabs basePath="/admin/negocios/verificacion" current={status === 'PENDING' ? '' : status} options={[{ label: 'Por revisar' }, { value: 'VERIFIED', label: 'Aprobados' }, { value: 'REJECTED', label: 'Rechazados' }]} />
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map((d) => (
            <li key={d.id} className="card p-5" data-testid="verificacion">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/negocios/${d.business.slug}`} className="font-semibold text-selva-900 hover:underline">{d.business.name}</Link>
                    {d.business.verifiedAt && <SelloVerificado />}
                  </p>
                  <p className="text-xs text-pizarra">{d.business.address}, {d.business.destination.name} · {formatPhone(d.business.phone)} {t('· Dueño:')} {d.business.owner.fullName}</p>
                  <p className="mt-2 text-sm"><strong>{VERIFICATION_DOC_LABELS[d.type]}</strong> · {d.originalName} · {(d.sizeBytes / 1024).toFixed(0)} {t('KB · enviado el')} {formatDate(d.createdAt, idioma)}</p>
                  {d.reviewNotes && <p className="mt-1 text-xs text-pizarra">Nota: {d.reviewNotes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={`/api/v1/admin/business-verifications/${d.id}/file`} className="btn-ghost text-sm">Descargar documento</a>
                  {d.status === 'PENDING' && (
                    <>
                      <ActionDialog label={t('Rechazar')} variant="danger" title={t('Rechazar documento')} description={t('El dueño verá el motivo y podrá subir otro.')} endpoint={`/admin/business-verifications/${d.id}`} method="PATCH" fixed={{ decision: 'REJECTED' }} fields={[{ name: 'notes', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Rechazar')} />
                      <ActionDialog label={t('Aprobar')} variant="primary" title={t('Aprobar y verificar')} description={t('El negocio mostrará el sello «Verificado» desde ya.')} endpoint={`/admin/business-verifications/${d.id}`} method="PATCH" fixed={{ decision: 'VERIFIED' }} submitLabel={t('Verificar negocio')} />
                    </>
                  )}
                  {user.role === 'ADMIN' && d.status === 'VERIFIED' && d.business.verifiedAt && (
                    <ActionDialog label={t('Quitar sello')} variant="ghost" title={t('Quitar verificación')} description={t('El negocio deja de mostrar el sello. Úsalo si el documento venció o tras un reporte confirmado.')} endpoint={`/admin/businesses/${d.business.id}/verification/revoke`} fields={[{ name: 'reason', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Quitar sello')} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={status === 'PENDING' ? t('No hay documentos por revisar') : t('No hay documentos en este estado')} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/verificacion" params={{ status: status === 'PENDING' ? undefined : status }} />
    </>
  );
}
