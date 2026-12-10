'use client';

import { useRouter } from 'next/navigation';
import { useTr, useIdioma } from '@/lib/i18n/cliente';
import { useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { labelsFor, PROVIDER_DOCUMENT_TYPES } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { FormAlert } from '@/components/forms/Field';

/** Solo PDF en todo el proyecto; el servidor vuelve a revisarlo por la firma real del archivo. */
const esPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export function DocumentUpload() {
  const tr = useTr();
  const LBL = labelsFor(useIdioma());
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  return (
    <form
      className="card grid gap-3 p-6 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        if (!(fd.get('file') instanceof File) || !(fd.get('file') as File).size) return setMsg({ kind: 'error', text: tr("Selecciona un archivo PDF (máximo 10 MB).", "Select a PDF file (max. 10 MB).") });
        if (!esPdf(fd.get('file') as File)) return setMsg({ kind: 'error', text: tr("Solo se aceptan documentos en PDF.", "Only PDF documents are accepted.") });
        setBusy(true);
        setMsg(null);
        try {
          await api('/providers/me/documents', { method: 'POST', form: fd });
          form.reset();
          setMsg({ kind: 'success', text: tr("Documento recibido. Quedó pendiente de verificación.", "Document received. It is pending verification.") });
          router.refresh();
        } catch (err) {
          setMsg({ kind: 'error', text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="doc-type" className="label">{tr("Tipo de documento", "Document type")}</label>
        <select id="doc-type" name="type" className="input">
          {PROVIDER_DOCUMENT_TYPES.map((t) => <option key={t} value={t}>{LBL.documentType[t]}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="doc-file" className="label">{tr("Archivo PDF (máx. 10 MB)", "PDF file (max. 10 MB)")}</label>
        <input id="doc-file" name="file" type="file" accept="application/pdf,.pdf" className="input file:mr-3 file:rounded-full file:border-0 file:bg-selva-50 file:px-3 file:py-1 file:text-selva-800" />
      </div>
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileUp className="h-4 w-4" aria-hidden />}{tr("Subir", "Upload")}</button>
      {msg && <div className="sm:col-span-3"><FormAlert kind={msg.kind}>{msg.text}</FormAlert></div>}
      <p className="text-xs text-pizarra sm:col-span-3">{tr("Los documentos se guardan en almacenamiento privado; solo tú y el equipo de verificación pueden descargarlos. Rechazamos PDF con contenido activo (JavaScript, formularios ejecutables).", "Documents are kept in private storage; only you and the verification team can download them. PDFs with active content (JavaScript, executable forms) are rejected.")}</p>
    </form>
  );
}
