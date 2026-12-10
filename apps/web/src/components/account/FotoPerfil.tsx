'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { useT } from '@/components/preferencias/Preferencias';
import { initials } from '@/components/dashboard/format';

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

/** Foto de perfil: elegir, ver antes de guardar, subir o quitar. La API valida y limpia la imagen. */
export function FotoPerfil({ nombre, url }: { nombre: string; url: string | null }) {
  const t = useT();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [actual, setActual] = useState(url);
  const [vista, setVista] = useState<string | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const elegir = (f: File | undefined) => {
    setError(null);
    setOk(null);
    if (!f) return;
    if (!TIPOS.includes(f.type)) { setError(t('Solo se permiten imágenes JPG, PNG o WebP')); return; }
    if (f.size > MAX_BYTES) { setError(t('La foto supera el máximo de 5 MB')); return; }
    if (vista) URL.revokeObjectURL(vista);
    setArchivo(f);
    setVista(URL.createObjectURL(f));
  };

  const guardar = async () => {
    if (!archivo) return;
    setOcupado(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('photo', archivo);
      const r = await api<{ avatarUrl: string }>('/users/me/avatar', { method: 'PUT', form });
      setActual(r.avatarUrl);
      setArchivo(null);
      if (vista) URL.revokeObjectURL(vista);
      setVista(null);
      setOk(t('Foto de perfil actualizada.'));
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? t(e.message) : t('No fue posible subir la foto'));
    } finally {
      setOcupado(false);
    }
  };

  const quitar = async () => {
    setOcupado(true);
    setError(null);
    try {
      await api('/users/me/avatar', { method: 'DELETE' });
      setActual(null);
      setOk(t('Quitamos tu foto de perfil.'));
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? t(e.message) : t('No fue posible quitar la foto'));
    } finally {
      setOcupado(false);
    }
  };

  const mostrar = vista ?? actual;
  return (
    <section className="card mb-6 flex flex-col gap-5 p-6 sm:flex-row sm:items-center" aria-labelledby="foto-perfil">
      <div className="relative shrink-0">
        <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-naranja-500 to-miel-400 text-3xl font-bold text-tinta shadow-tarjeta ring-4 ring-white">
          {mostrar ? <img src={mostrar} alt={t('Tu foto de perfil')} className="h-full w-full object-cover" /> : <span aria-hidden>{initials(nombre) || '·'}</span>}
        </div>
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="absolute right-0 bottom-0 grid h-10 w-10 place-items-center rounded-full bg-selva-900 text-white shadow-md ring-4 ring-white transition hover:scale-105 hover:bg-selva-800"
          aria-label={t('Elegir foto de perfil')}
        >
          <Camera className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="min-w-0 flex-1">
        <h2 id="foto-perfil" className="text-lg font-semibold text-selva-900">{t('Foto de perfil')}</h2>
        <p className="mt-1 text-sm text-pizarra">{t('JPG, PNG o WebP de hasta 5 MB. Se verá en tu panel y en el menú de tu cuenta. Quitamos la ubicación y otros datos ocultos de la imagen.')}</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="mt-4 flex flex-wrap gap-2">
          {archivo ? (
            <>
              <button type="button" className="btn-primary" onClick={guardar} disabled={ocupado}>
                {ocupado && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t('Guardar foto')}
              </button>
              <button type="button" className="btn-ghost" disabled={ocupado} onClick={() => { if (vista) URL.revokeObjectURL(vista); setVista(null); setArchivo(null); }}>{t('Cancelar')}</button>
            </>
          ) : (
            <>
              <button type="button" className="btn-ghost" onClick={() => input.current?.click()} disabled={ocupado}><Camera className="h-4 w-4" aria-hidden />{actual ? t('Cambiar foto') : t('Subir foto')}</button>
              {actual && (
                <button type="button" className="btn-ghost text-coral-600" onClick={quitar} disabled={ocupado}>
                  {ocupado ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}{t('Quitar')}
                </button>
              )}
            </>
          )}
        </div>
        <p className="mt-2 min-h-5 text-sm" role="status" aria-live="polite">
          {error && <span className="text-coral-600">{error}</span>}
          {ok && <span className="text-selva-700">{ok}</span>}
        </p>
      </div>
    </section>
  );
}
