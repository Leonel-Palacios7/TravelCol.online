import { labelsFor, type ProviderDocumentType } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { formatDate } from '@/lib/format';
import type { ProviderMe } from '@/lib/types';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DocumentUpload } from '@/components/provider/DocumentUpload';

export default async function DocumentosPage() {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const me = await apiGet<ProviderMe>('/providers/me');
  return (
    <>
      <PanelTitle title={tr("Documentos de verificación", "Verification documents")}>
        {tr("Sube el certificado de RNT vigente, RUT, Cámara de Comercio y pólizas. Estado del RNT:", "Upload the valid RNT certificate, RUT, Chamber of Commerce and insurance policies. RNT status:")} <strong>{me.rntVerified ? tr('verificado', 'verified') : tr('pendiente de verificación', 'pending verification')}</strong>.
      </PanelTitle>
      <DocumentUpload />
      <Section title={tr("Documentos enviados", "Documents sent")}>
        <TableCard>
          <thead><tr><th>{tr("Tipo", "Type")}</th><th>{tr("Archivo", "File")}</th><th>{tr("Enviado", "Sent")}</th><th>{tr("Estado", "Status")}</th><th></th></tr></thead>
          <tbody>
            {me.documents.map((d) => (
              <tr key={d.id}>
                <td>{LBL.documentType[d.type as ProviderDocumentType] ?? d.type}</td>
                <td className="max-w-48 truncate">{d.originalName}</td>
                <td>{formatDate(d.createdAt, tr.idioma)}</td>
                <td><StatusBadge status={d.status} />{d.reviewNotes && <p className="mt-1 text-xs text-pizarra">{d.reviewNotes}</p>}</td>
                <td><a className="text-sm text-tierra-600 hover:underline" href={`/api/v1/providers/me/documents/${d.id}/file`}>{tr("Descargar", "Download")}</a></td>
              </tr>
            ))}
            {!me.documents.length && <tr><td colSpan={5} className="text-pizarra">{tr("Aún no has subido documentos.", "You haven’t uploaded documents yet.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
