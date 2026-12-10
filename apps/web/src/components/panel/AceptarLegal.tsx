'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';

export interface DocPendiente {
  id: string;
  type: 'TERMS' | 'PRIVACY' | 'PROVIDER_TERMS';
  version: string;
  title: string;
}

const RUTA: Record<DocPendiente['type'], string> = { TERMS: '/legal/terminos', PRIVACY: '/legal/privacidad', PROVIDER_TERMS: '/legal/proveedores' };

export function AceptarLegal({ docs }: { docs: DocPendiente[] }) {
  const tr = useTr();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState(false);
  if (hecho) return null;

  const aceptar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await api('/users/me/legal/accept', { body: { documentIds: docs.map((d) => d.id) } });
      setHecho(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : tr("No fue posible guardar tu aceptación", "We couldn’t save your acceptance"));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section role="region" aria-labelledby="aviso-legal-titulo" className="border-b border-naranja-200 bg-naranja-50" data-testid="aviso-legal">
      <div className="container-tc flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
          <div className="text-sm text-tinta">
            <p id="aviso-legal-titulo" className="font-semibold text-selva-900">{tr("Actualizamos nuestras condiciones", "We updated our terms")}</p>
            <p>
              {tr("Revisa", "Review")}{' '}
              {docs.map((d, i) => (
                <span key={d.id}>
                  {i > 0 && ' y '}
                  <Link href={RUTA[d.type]} target="_blank" className="font-medium text-naranja-700 underline underline-offset-2">{d.title}</Link>
                  {' '}{tr("(versión", "(version")} {d.version})
                </span>
              ))}
              {tr(". Para seguir usando tu cuenta con normalidad necesitamos que las aceptes.", ". To keep using your account normally, we need you to accept them.")}
            </p>
            <label className="mt-2 flex items-center gap-2">
              <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="h-4 w-4 accent-naranja-600" data-testid="aviso-legal-check" />
              {tr("Leí y acepto los documentos actualizados", "I have read and accept the updated documents")}
            </label>
            {error && <p className="mt-1 text-sm text-red-700" role="alert">{error}</p>}
          </div>
        </div>
        <button type="button" className="btn-primary shrink-0" disabled={!ok || enviando} onClick={() => void aceptar()} data-testid="aviso-legal-aceptar">
          {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Aceptar", "Accept")}
        </button>
      </div>
    </section>
  );
}
