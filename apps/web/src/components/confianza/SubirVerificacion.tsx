'use client';

import { useRef, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { Loader2, Upload } from 'lucide-react';
import { VERIFICATION_DOC_LABELS, VERIFICATION_DOC_TYPES } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';

const MAX_BYTES = 10 * 1024 * 1024;

export function SubirVerificacion({ businessId }: { businessId: string }) {
  const tr = useTr();
  const router = useRouter();
  const archivo = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const form = new FormData(e.currentTarget);
        const f = form.get('file');
        if (!(f instanceof File) || !f.size) return setError('Adjunta el documento');
        if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return setError('Solo se aceptan documentos en PDF');
        if (f.size > MAX_BYTES) return setError('El archivo debe pesar máximo 10 MB');
        setBusy(true);
        try {
          await api(`/me/businesses/${businessId}/verification`, { form });
          if (archivo.current) archivo.current.value = '';
          router.refresh();
        } catch (err) {
          setError(err instanceof ClientApiError ? err.message : tr("No se pudo subir el documento", "The document couldn’t be uploaded"));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="tipo-doc" className="label">{tr("Tipo de documento", "Document type")}</label>
        <select id="tipo-doc" name="type" className="input" defaultValue="RUT">
          {VERIFICATION_DOC_TYPES.map((t) => <option key={t} value={t}>{VERIFICATION_DOC_LABELS[t]}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="archivo-doc" className="label">{tr("Archivo PDF (máx. 10 MB)", "PDF file (max. 10 MB)")}</label>
        <input ref={archivo} id="archivo-doc" name="file" type="file" accept="application/pdf,.pdf" className="input file:mr-3 file:rounded-full file:border-0 file:bg-naranja-100 file:px-3 file:py-1 file:text-sm" required />
      </div>
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}{tr("Enviar", "Send")}
      </button>
      {error && <p role="alert" className="text-sm text-coral-600 sm:col-span-3">{error}</p>}
    </form>
  );
}
