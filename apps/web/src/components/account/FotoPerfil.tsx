'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useTr } from '@/lib/i18n/cliente';
import { Avatar } from '@/components/ui/Avatar';
import { FormAlert } from '@/components/forms/Field';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

/** Sube, cambia o quita la foto de perfil. El servidor la recorta cuadrada y le borra los datos EXIF/GPS. */
export function FotoPerfil({ nombre, url }: { nombre: string; url: string | null }) {
  const tr = useTr();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [actual, setActual] = useState(url);
  const [vista, setVista] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  async function subir(file: File) {
    setMsg(null);
    if (!TIPOS.includes(file.type)) return setMsg({ kind: 'error', text: tr('Usa una foto JPG, PNG o WebP.', 'Use a JPG, PNG or WebP photo.') });
    if (file.size > MAX_MB * 1024 * 1024) return setMsg({ kind: 'error', text: tr(`La foto pesa más de ${MAX_MB} MB.`, `The photo is larger than ${MAX_MB} MB.`) });
    const previa = URL.createObjectURL(file);
    setVista(previa);
    setCargando(true);
    try {
      const form = new FormData();
      form.append('photo', file);
      const r = await api<{ avatarUrl: string }>('/users/me/avatar', { method: 'PUT', form });
      setActual(r.avatarUrl);
      setMsg({ kind: 'success', text: tr('Foto de perfil actualizada.', 'Profile photo updated.') });
      router.refresh();
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message });
    } finally {
      setVista(null);
      URL.revokeObjectURL(previa);
      setCargando(false);
      if (input.current) input.current.value = '';
    }
  }

  async function quitar() {
    setMsg(null);
    setCargando(true);
    try {
      await api('/users/me/avatar', { method: 'DELETE' });
      setActual(null);
      setMsg({ kind: 'success', text: tr('Quitaste tu foto de perfil.', 'You removed your profile photo.') });
      router.refresh();
    } catch (e) {
      setMsg({ kind: 'error', text: (e as Error).message });
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center" aria-labelledby="foto-perfil-titulo" data-testid="foto-perfil">
      <div className="relative shrink-0">
        <Avatar nombre={nombre} url={vista ?? actual} size={96} className="ring-4 ring-naranja-100" />
        {cargando && <span className="absolute inset-0 grid place-items-center rounded-full bg-white/60"><Loader2 className="h-6 w-6 animate-spin text-naranja-600" aria-hidden /></span>}
      </div>
      <div className="min-w-0 flex-1">
        <h2 id="foto-perfil-titulo" className="font-semibold text-selva-900">{tr('Foto de perfil', 'Profile photo')}</h2>
        <p className="mt-1 text-sm text-pizarra">{tr('Se ve en tu panel, en tus reseñas y en los mensajes con los negocios. JPG, PNG o WebP de hasta 5 MB; la recortamos cuadrada y le quitamos la ubicación.', 'Shown in your panel, your reviews and your messages with businesses. JPG, PNG or WebP up to 5 MB; we crop it square and remove location data.')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input ref={input} id="foto-perfil-archivo" type="file" accept={TIPOS.join(',')} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void subir(f); }} disabled={cargando} />
          <label htmlFor="foto-perfil-archivo" className="btn-primary cursor-pointer">
            <Camera className="h-4 w-4" aria-hidden /> {actual ? tr('Cambiar foto', 'Change photo') : tr('Subir foto', 'Upload photo')}
          </label>
          {actual && (
            <button type="button" className="btn-ghost" onClick={quitar} disabled={cargando}>
              <Trash2 className="h-4 w-4" aria-hidden /> {tr('Quitar', 'Remove')}
            </button>
          )}
        </div>
        {msg && <div className="mt-3"><FormAlert kind={msg.kind}>{msg.text}</FormAlert></div>}
      </div>
    </section>
  );
}
