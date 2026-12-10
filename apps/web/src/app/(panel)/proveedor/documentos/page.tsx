import { LABELS, type ProviderDocumentType } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { formatDate } from '@/lib/format';
import type { ProviderMe } from '@/lib/types';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DocumentUpload } from '@/components/provider/DocumentUpload';

import { getT, getIdioma } from '@/lib/i18n/server';
export default async function DocumentosPage() {
  const idioma = await getIdioma();
  const t = await getT();
  const me = await apiGet<ProviderMe>('/providers/me');
  return (
    <>
      <PanelTitle title={t('Documentos de verificación')}>
        {t('Sube el certificado de RNT vigente, RUT, Cámara de Comercio y pólizas. Estado del RNT:')} <strong>{t(me.rntVerified ? 'verificado' : 'pendiente de verificación')}</strong>.
      </PanelTitle>
      <DocumentUpload />
      <Section title={t('Documentos enviados')}>
        <TableCard>
          <thead><tr><th>{t('Tipo')}</th><th>{t('Archivo')}</th><th>{t('Enviado')}</th><th>{t('Estado')}</th><th></th></tr></thead>
          <tbody>
            {me.documents.map((d) => (
              <tr key={d.id}>
                <td>{t(LABELS.documentType[d.type as ProviderDocumentType] ?? d.type)}</td>
                <td className="max-w-48 truncate">{d.originalName}</td>
                <td>{formatDate(d.createdAt, idioma)}</td>
                <td><StatusBadge status={d.status} />{d.reviewNotes && <p className="mt-1 text-xs text-pizarra">{d.reviewNotes}</p>}</td>
                <td><a className="text-sm text-tierra-600 hover:underline" href={`/api/v1/providers/me/documents/${d.id}/file`}>Descargar</a></td>
              </tr>
            ))}
            {!me.documents.length && <tr><td colSpan={5} className="text-pizarra">{t('Aún no has subido documentos.')}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
