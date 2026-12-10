import Link from 'next/link';
import { VERIFICATION_DOC_LABELS } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate, formatPhone } from '@/lib/format';
import type { AdminVerificationRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { SelloVerificado } from '@/components/confianza/SelloVerificado';

/** Cola de verificación de negocios: revisar RUT, Cámara de Comercio o RNT y otorgar el sello. */
export default async function AdminVerificacionPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/negocios/verificacion', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status === 'VERIFIED' || sp.status === 'REJECTED' ? sp.status : 'PENDING';
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await apiGet<Paged<AdminVerificationRow>>(`/admin/business-verifications?status=${status}&page=${page}`);

  return (
    <>
      <PanelTitle title={tr("Verificación de negocios", "Business verification")}>
        {tr("Compara el documento con la ficha: nombre o razón social, NIT o cédula del dueño, municipio y vigencia. Al aprobar, el negocio muestra el sello «Verificado». Cada descarga queda en la auditoría.", "Compare the document with the listing: name or legal name, owner’s tax ID or national ID, town and validity. Once approved, the business shows the “Verified” badge. Every download is recorded in the audit log.")}
      </PanelTitle>
      <StatusTabs basePath="/admin/negocios/verificacion" current={status === 'PENDING' ? '' : status} options={[{ label: tr("Por revisar", "To review") }, { value: 'VERIFIED', label: tr("Aprobados", "Approved") }, { value: 'REJECTED', label: tr("Rechazados", "Rejected") }]} />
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
                  <p className="text-xs text-pizarra">{d.business.address}, {d.business.destination.name} · {formatPhone(d.business.phone)} {tr("· Dueño:", "· Owner:")} {d.business.owner.fullName}</p>
                  <p className="mt-2 text-sm"><strong>{VERIFICATION_DOC_LABELS[d.type]}</strong> · {d.originalName} · {(d.sizeBytes / 1024).toFixed(0)} {tr("KB · enviado el", "KB · sent on")} {formatDate(d.createdAt, tr.idioma)}</p>
                  {d.reviewNotes && <p className="mt-1 text-xs text-pizarra">{tr("Nota:", "Note:")} {d.reviewNotes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={`/api/v1/admin/business-verifications/${d.id}/file`} className="btn-ghost text-sm">{tr("Descargar documento", "Download document")}</a>
                  {d.status === 'PENDING' && (
                    <>
                      <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={tr("Rechazar documento", "Reject document")} description={tr("El dueño verá el motivo y podrá subir otro.", "The owner will see the reason and can upload another.")} endpoint={`/admin/business-verifications/${d.id}`} method="PATCH" fixed={{ decision: 'REJECTED' }} fields={[{ name: 'notes', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                      <ActionDialog label={tr("Aprobar", "Approve")} variant="primary" title={tr("Aprobar y verificar", "Approve and verify")} description={tr("El negocio mostrará el sello «Verificado» desde ya.", "The business will show the “Verified” badge right away.")} endpoint={`/admin/business-verifications/${d.id}`} method="PATCH" fixed={{ decision: 'VERIFIED' }} submitLabel={tr("Verificar negocio", "Verify business")} />
                    </>
                  )}
                  {user.role === 'ADMIN' && d.status === 'VERIFIED' && d.business.verifiedAt && (
                    <ActionDialog label={tr("Quitar sello", "Remove badge")} variant="ghost" title={tr("Quitar verificación", "Remove verification")} description={tr("El negocio deja de mostrar el sello. Úsalo si el documento venció o tras un reporte confirmado.", "The business stops showing the badge. Use it if the document expired or after a confirmed report.")} endpoint={`/admin/businesses/${d.business.id}/verification/revoke`} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Quitar sello", "Remove badge")} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={status === 'PENDING' ? tr('No hay documentos por revisar', 'No documents to review') : tr("No hay documentos en este estado", "No documents with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/verificacion" params={{ status: status === 'PENDING' ? undefined : status }} />
    </>
  );
}
