'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, ShieldCheck } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';

interface Pendiente {
  id: string;
  type: 'TERMS' | 'PRIVACY' | 'PROVIDER_TERMS';
  version: string;
  title: string;
}

const RUTA: Record<Pendiente['type'], string> = {
  TERMS: '/legal/terminos',
  PRIVACY: '/legal/privacidad',
  PROVIDER_TERMS: '/legal/proveedores',
};

/**
 * Cuando se publica una versión nueva de los términos, de la política de datos o de las
 * condiciones para proveedores, el panel pide aceptarla antes de seguir (Ley 1581 y Ley 1480:
 * la autorización debe corresponder a la versión vigente). La aceptación queda registrada.
 */
export function AceptarTerminos() {
  const t = useT();
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let vivo = true;
    api<Pendiente[]>('/users/me/legal-pending')
      .then((p) => { if (vivo) setPendientes(p); })
      .catch(() => { /* sin sesión o sin conexión: la guardia de sesión se encarga */ });
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    if (pendientes.length && !dialogo.current?.open) dialogo.current?.showModal();
  }, [pendientes]);

  const aceptar = async () => {
    setEnviando(true);
    setError('');
    try {
      await api('/users/me/legal-accept', { body: { documentIds: pendientes.map((p) => p.id) } });
      dialogo.current?.close();
      setPendientes([]);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'No fue posible registrar tu aceptación');
    } finally {
      setEnviando(false);
    }
  };

  if (!pendientes.length) return null;
  return (
    <dialog
      ref={dialogo}
      aria-labelledby="terminos-titulo"
      // No se puede cerrar con Escape: hay que aceptar para seguir usando el panel.
      onCancel={(e) => e.preventDefault()}
      className="m-auto w-[min(92vw,30rem)] overflow-hidden rounded-3xl bg-white p-0 text-selva-900 shadow-suave backdrop:bg-selva-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-selva-700"><ShieldCheck className="h-4 w-4" aria-hidden />Actualizamos nuestras condiciones</p>
        <h2 id="terminos-titulo" className="mt-1 text-xl font-bold">{t('Revisa y acepta para continuar')}</h2>
        <p className="mt-2 text-sm text-pizarra">{t('Publicamos una versión nueva de estos documentos. Tu aceptación queda registrada con la fecha y la versión.')}</p>
        <ul className="mt-4 grid gap-2">
          {pendientes.map((p) => (
            <li key={p.id}>
              <a href={RUTA[p.type]} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-2xl p-3 ring-1 ring-selva-900/10 transition hover:bg-crema hover:ring-naranja-300">
                <FileText className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(p.title)}</span>
                  <span className="text-xs text-pizarra">{t('Versión')} {p.version} {t('· se abre en otra pestaña')}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <label className="mt-4 flex items-start gap-2 text-sm">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className="mt-0.5 h-4 w-4 accent-selva-700" />
          <span>{t('Leí y acepto')} {pendientes.length > 1 ? t('estos documentos') : t('este documento')}.</span>
        </label>
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-coral-600">{error}</p>}
        <button
          type="button"
          onClick={aceptar}
          disabled={!acepto || enviando}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-selva-800 px-5 py-3 font-semibold text-white transition hover:bg-selva-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t('Aceptar y continuar')}
        </button>
      </div>
    </dialog>
  );
}
