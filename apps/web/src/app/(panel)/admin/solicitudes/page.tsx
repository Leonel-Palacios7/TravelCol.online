import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { getTr } from '@/lib/i18n/server';
import { formatDate, formatPhone } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row {
  id: string; businessName: string; legalName: string; taxId: string; rntNumber: string | null; contactPhone: string; description: string;
  status: string; reviewNotes: string | null; createdAt: string;
  user: { email: string; fullName: string; emailVerifiedAt: string | null }; destination: { name: string };
}

export default async function SolicitudesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/solicitudes', ['ADMIN', 'SUPPORT']);
  const status = (await searchParams).status ?? 'PENDING';
  const rows = await apiGet<Row[]>(`/admin/provider-applications?status=${encodeURIComponent(status)}`);
  return (
    <>
      <PanelTitle title={tr("Solicitudes de proveedor", "Provider applications")}>{tr("Verifica identidad, NIT y RNT en fuentes oficiales antes de aprobar. Aprobar crea el perfil y otorga el rol de proveedor.", "Check identity, tax ID and RNT in official sources before approving. Approving creates the profile and grants the provider role.")}</PanelTitle>
      <StatusTabs basePath="/admin/solicitudes" current={status} options={[{ value: 'PENDING', label: tr("Pendientes", "Pending") }, { value: 'APPROVED', label: tr("Aprobadas", "Approved") }, { value: 'REJECTED', label: tr("Rechazadas", "Rejected") }]} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((a) => (
            <article key={a.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-selva-900">{a.businessName}</p>
                  <p className="text-sm text-pizarra">{a.legalName} {tr("· NIT", "· Tax ID")} {a.taxId} {tr("· RNT", "· RNT")} {a.rntNumber ?? 'no informado'} · {a.destination.name}</p>
                  <p className="text-sm text-pizarra">{a.user.fullName} · {a.user.email} {a.user.emailVerifiedAt ? tr('(correo verificado)', '(email verified)') : tr('(correo sin verificar)', '(email not verified)')} · {formatPhone(a.contactPhone)}</p>
                </div>
                <div className="text-right"><StatusBadge status={a.status} /><p className="mt-1 text-xs text-pizarra">{formatDate(a.createdAt, tr.idioma)}</p></div>
              </div>
              <p className="mt-3 text-sm whitespace-pre-line">{a.description}</p>
              {a.reviewNotes && <p className="mt-2 text-sm text-pizarra">{tr("Notas:", "Notes:")} {a.reviewNotes}</p>}
              {a.status === 'PENDING' && user.role === 'ADMIN' && (
                <div className="mt-4 flex gap-2 border-t border-selva-900/10 pt-4">
                  <ActionDialog label={tr("Aprobar", "Approve")} variant="primary" title={`Aprobar a ${a.businessName}`} description={tr("Confirma que verificaste el RNT en el registro oficial (rnt.confecamaras.co) y la identidad del solicitante.", "Confirm that you checked the RNT in the official registry (rnt.confecamaras.co) and the applicant’s identity.")} endpoint={`/admin/provider-applications/${a.id}/decision`} fixed={{ decision: 'APPROVE' }} fields={[{ name: 'notes', label: tr("Notas de verificación", "Verification notes"), type: 'textarea', required: true }]} submitLabel={tr("Aprobar", "Approve")} />
                  <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={`Rechazar a ${a.businessName}`} endpoint={`/admin/provider-applications/${a.id}/decision`} fixed={{ decision: 'REJECT' }} fields={[{ name: 'notes', label: tr("Motivo (se envía al solicitante)", "Reason (sent to the applicant)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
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
