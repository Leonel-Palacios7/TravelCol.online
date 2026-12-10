'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import type { MediaItem } from '@/lib/types';
import { Foto } from '@/components/ui/Foto';
import { FormAlert } from '@/components/forms/Field';

/**
 * Fotos que el dueño sube de su negocio o de una habitación. La primera es la portada.
 * `base` es la ruta de la API: /me/businesses/:id/media o /me/businesses/:id/rooms/:roomId/media.
 */
export function GestorFotos({ base, max, titulo, ayuda, permitirPortada = true }: { base: string; max: number; titulo: string; ayuda: string; permitirPortada?: boolean }) {
  const tr = useTr();
  const [fotos, setFotos] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const cargar = useCallback(() => api<MediaItem[]>(base).then(setFotos).catch((e: Error) => setError(e.message)), [base]);
  useEffect(() => { void cargar(); }, [cargar]);

  const accion = async (fn: () => Promise<MediaItem[]>) => {
    setError(null);
    setOcupado(true);
    try {
      setFotos(await fn());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const subir = (files: FileList | null) => {
    if (!files?.length) return;
    const form = new FormData();
    for (const f of Array.from(files).slice(0, 6)) form.append('photos', f);
    void accion(() => api<MediaItem[]>(base, { method: 'POST', form }));
    if (input.current) input.current.value = '';
  };

  const lleno = (fotos?.length ?? 0) >= max;
  return (
    <section className="card p-6" aria-labelledby={`fotos-${base}`} data-testid="gestor-fotos">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`fotos-${base}`} className="text-lg font-semibold text-selva-900">{titulo}</h2>
          <p className="mt-1 text-sm text-pizarra">{ayuda} {tr("JPG, PNG o WebP, máximo 5 MB cada una. Quitamos la ubicación GPS de las fotos.", "JPG, PNG or WebP, up to 5 MB each. We remove GPS location from photos.")}</p>
        </div>
        <label className={`btn-primary ${lleno || ocupado ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
          {ocupado ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
          {tr("Subir fotos", "Upload photos")}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={lleno || ocupado} onChange={(e) => subir(e.target.files)} />
        </label>
      </div>
      {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
      {fotos === null ? (
        <p className="mt-4 text-sm text-pizarra">{tr("Cargando fotos…", "Loading photos…")}</p>
      ) : fotos.length === 0 ? (
        <p className="mt-4 rounded-xl bg-miel-100 p-4 text-sm text-tinta">{tr("Aún no tienes fotos. Los negocios con fotos reales reciben muchas más visitas y mensajes.", "You don’t have photos yet. Businesses with real photos get many more visits and messages.")}</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fotos.map((f, i) => (
            <li key={f.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-selva-50 ring-1 ring-selva-900/10">
              <Foto src={f.url} alt={f.alt} sizes="200px" />
              {i === 0 && permitirPortada && <span className="absolute top-2 left-2 rounded-full bg-naranja-500 px-2 py-0.5 text-[11px] font-semibold text-tinta">{tr("Portada", "Cover")}</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5">
                {i > 0 && permitirPortada && (
                  <button type="button" disabled={ocupado} onClick={() => void accion(() => api<MediaItem[]>(`${base}/${f.id}/cover`, { method: 'PUT' }))}
                    className="rounded-full bg-white/95 p-1.5 text-selva-900 shadow hover:bg-white" aria-label={tr(`Usar la foto ${i + 1} como portada`, `Use photo ${i + 1} as cover`)}>
                    <Star className="h-4 w-4" />
                  </button>
                )}
                <button type="button" disabled={ocupado} onClick={() => void accion(() => api<MediaItem[]>(`${base}/${f.id}`, { method: 'DELETE' }))}
                  className="rounded-full bg-white/95 p-1.5 text-coral-600 shadow hover:bg-white" aria-label={tr(`Eliminar la foto ${i + 1}`, `Delete photo ${i + 1}`)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-pizarra">{fotos?.length ?? 0} de {max} {tr("fotos. Sube solo fotos propias o con permiso de uso.", "photos. Upload only your own photos or ones you have permission to use.")}</p>
    </section>
  );
}
