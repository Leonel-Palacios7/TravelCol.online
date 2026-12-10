import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { labelsFor, type ProviderDocumentType } from '@travelcol/contracts';
import { apiGetOrNull } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate, formatPhone } from '@/lib/format';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Detail {
  id: string; slug: string; businessName: string; legalName: string; taxId: string; rntNumber: string | null; rntVerifiedAt: string | null;
  contactPhone: string; description: string; status: string; isDemo: boolean;
  user: { email: string; fullName: string; phone: string | null };
  documents: Array<{ id: string; type: string; originalName: string; status: string; reviewNotes: string | null; createdAt: string; sizeBytes: number }>;
  services: Array<{ id: string; title: string; status: string; slug: string }>;
}

export default async function ProveedorDetalle({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const user = await requireSession('/admin/proveedores', ['ADMIN', 'SUPPORT']);
  const { id } = await params;
  const p = await apiGetOrNull<Detail>(`/admin/providers/${id}`);
  if (!p) notFound();
  const isAdmin = user.role === 'ADMIN';
  return (
    <>
      <Link href="/admin/proveedores" className="text-sm text-tierra-600 hover:underline">{tr("← Proveedores", "← Providers")}</Link>
      <PanelTitle
        title={p.businessName}
        actions={
          <>
            <StatusBadge status={p.status} className="self-center text-sm" />
            {isAdmin && p.status === 'APPROVED' && <ActionDialog label={tr("Suspender", "Suspend")} variant="danger" small={false} title={tr("Suspender proveedor", "Suspend provider")} description={tr("Sus experiencias dejarán de admitir reservas. Las reservas confirmadas no se cancelan automáticamente.", "Its experiences will stop accepting bookings. Confirmed bookings are not cancelled automatically.")} endpoint={`/admin/providers/${p.id}/status`} method="PATCH" fixed={{ status: 'SUSPENDED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Suspender", "Suspend")} />}
            {isAdmin && p.status === 'SUSPENDED' && <ActionDialog label={tr("Reactivar", "Reactivate")} variant="primary" small={false} title={tr("Reactivar proveedor", "Reactivate provider")} endpoint={`/admin/providers/${p.id}/status`} method="PATCH" fixed={{ status: 'APPROVED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea' }]} submitLabel={tr("Reactivar", "Reactivate")} />}
          </>
        }
      >
        {p.isDemo && <DemoBadge />} {p.legalName} {tr("· NIT", "· Tax ID")} {p.taxId}
      </PanelTitle>
      <div className="card grid gap-4 p-6 text-sm sm:grid-cols-3">
        <div><p className="text-xs text-pizarra uppercase">{tr("Titular de la cuenta", "Account holder")}</p><p className="font-medium">{p.user.fullName}</p><p>{p.user.email}</p></div>
        <div><p className="text-xs text-pizarra uppercase">{tr("Contacto", "Contact")}</p><p>{formatPhone(p.contactPhone)}</p></div>
        <div><p className="text-xs text-pizarra uppercase">RNT</p><p className="font-medium">{p.rntNumber ?? tr("No informado", "Not provided")}</p><p>{p.rntVerifiedAt ? `Verificado el ${formatDate(p.rntVerifiedAt, tr.idioma)}` : tr("Sin verificar", "Not verified")}</p></div>
        <p className="text-pizarra sm:col-span-3">{p.description}</p>
      </div>
      <Section title={tr("Documentos", "Documents")}>
        <TableCard>
          <thead><tr><th>{tr("Tipo", "Type")}</th><th>{tr("Archivo", "File")}</th><th>{tr("Enviado", "Sent")}</th><th>{tr("Estado", "Status")}</th><th className="text-right">{tr("Acciones", "Actions")}</th></tr></thead>
          <tbody>
            {p.documents.map((d) => (
              <tr key={d.id}>
                <td>{LBL.documentType[d.type as ProviderDocumentType] ?? d.type}</td>
                <td className="max-w-48 truncate"><a href={`/api/v1/admin/documents/${d.id}/file`} className="text-tierra-600 hover:underline">{d.originalName}</a><span className="block text-xs text-pizarra">{Math.round(d.sizeBytes / 1024)} KB</span></td>
                <td>{formatDate(d.createdAt, tr.idioma)}</td>
                <td><StatusBadge status={d.status} />{d.reviewNotes && <p className="text-xs text-pizarra">{d.reviewNotes}</p>}</td>
                <td className="text-right">
                  {d.status === 'PENDING' && (
                    <div className="flex justify-end gap-2">
                      <ActionDialog label={tr("Verificar", "Verify")} variant="primary" title={tr("Verificar documento", "Verify document")} description={d.type === 'RNT' ? 'Al verificar el RNT, el proveedor queda marcado con RNT verificado. Confírmalo en el registro oficial.' : undefined} endpoint={`/admin/documents/${d.id}`} method="PATCH" fixed={{ status: 'VERIFIED' }} fields={[{ name: 'notes', label: tr("Notas", "Notes"), type: 'textarea' }]} submitLabel={tr("Verificar", "Verify")} />
                      <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={tr("Rechazar documento", "Reject document")} endpoint={`/admin/documents/${d.id}`} method="PATCH" fixed={{ status: 'REJECTED' }} fields={[{ name: 'notes', label: tr("Motivo (se informa al proveedor)", "Reason (shared with the provider)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!p.documents.length && <tr><td colSpan={5} className="text-pizarra">{tr("El proveedor no ha subido documentos.", "The provider hasn’t uploaded documents.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
      <Section title={tr("Experiencias", "Experiences")}>
        <ul className="card divide-y divide-selva-900/5 p-2">
          {p.services.map((s) => (
            <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm"><span>{s.title}</span><StatusBadge status={s.status} /></li>
          ))}
          {!p.services.length && <li className="px-3 py-2 text-sm text-pizarra">{tr("Sin experiencias.", "No experiences.")}</li>}
        </ul>
      </Section>
    </>
  );
}
