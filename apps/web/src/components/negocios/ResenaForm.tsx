'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Camera, Star, X } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';

const MAX_FOTOS = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const ETIQUETAS = ['', 'Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente'];

/** Formulario de reseña con estrellas y hasta 3 fotos. Las fotos se limpian (EXIF/GPS) en el servidor. */
export function ResenaForm({ businessId, nombre, loggedIn, next }: { businessId: string; nombre: string; loggedIn: boolean; next: string }) {
  const t = useT();
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [fotos, setFotos] = useState<Array<{ file: File; url: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  // Libera las vistas previas al salir.
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  if (!loggedIn) {
    return (
      <div className="rounded-xl2 border border-dashed border-selva-900/15 bg-white p-6 text-center">
        <p className="font-semibold text-selva-900">{t('¿Conoces')} {nombre}?</p>
        <p className="mt-1 text-sm text-pizarra">{t('Inicia sesión para calificarlo y subir fotos.')}</p>
        <Link href={`/ingresar?next=${encodeURIComponent(next)}`} className="btn-primary mt-4">{t('Escribir una reseña')}</Link>
      </div>
    );
  }
  if (ok) {
    return <p role="status" className="rounded-xl2 bg-selva-50 p-6 text-center font-semibold text-selva-900">{ok}</p>;
  }

  const agregar = (lista: FileList | null) => {
    setError(null);
    const nuevas: Array<{ file: File; url: string }> = [];
    for (const f of Array.from(lista ?? [])) {
      if (fotos.length + nuevas.length >= MAX_FOTOS) { setError(`Máximo ${MAX_FOTOS} fotos`); break; }
      if (!TIPOS.includes(f.type)) { setError(t('Solo fotos JPG, PNG o WebP')); continue; }
      if (f.size > MAX_BYTES) { setError(t('Cada foto debe pesar máximo 5 MB')); continue; }
      const url = URL.createObjectURL(f);
      urls.current.push(url);
      nuevas.push({ file: f, url });
    }
    setFotos((prev) => [...prev, ...nuevas]);
    if (input.current) input.current.value = '';
  };

  const activo = hover || rating;

  return (
    <form
      className="card space-y-4 p-6"
      aria-label={t('Reseña de {p0}', { p0: nombre })}
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (!rating) return setError(t('Elige de 1 a 5 estrellas'));
        if (comment.trim().length < 15) return setError(t('Cuéntanos un poco más (mínimo 15 caracteres)'));
        const form = new FormData();
        form.set('rating', String(rating));
        form.set('comment', comment.trim());
        fotos.forEach((f) => form.append('photos', f.file));
        setEnviando(true);
        try {
          const r = await api<{ status: string }>(`/businesses/${businessId}/reviews`, { form });
          setOk(r.status === 'PUBLISHED' ? t('¡Gracias! Tu reseña ya está publicada.') : t('Gracias. Tu reseña quedó en revisión porque contiene enlaces.'));
          router.refresh();
        } catch (err) {
          setError(err instanceof ClientApiError ? err.message : t('No pudimos publicar tu reseña'));
        } finally {
          setEnviando(false);
        }
      }}
    >
      <h3 className="text-lg font-semibold text-selva-900">{t('Escribe tu reseña')}</h3>
      <fieldset>
        <legend className="label">{t('Tu calificación')}</legend>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <Star
                className={cn('h-8 w-8 transition peer-focus-visible:ring-2 peer-focus-visible:ring-naranja-500 rounded', n <= activo ? 'scale-110 fill-miel-500 text-miel-500' : 'text-miel-500/40')}
                aria-hidden
              />
              <span className="sr-only">{n} {n === 1 ? 'estrella' : 'estrellas'} · {ETIQUETAS[n]}</span>
            </label>
          ))}
          <span className="ml-2 text-sm font-semibold text-selva-900" aria-hidden>{ETIQUETAS[activo]}</span>
        </div>
      </fieldset>
      <div>
        <label htmlFor="resena-comentario" className="label">Tu experiencia</label>
        <textarea id="resena-comentario" className="input min-h-28" maxLength={1500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('¿Qué compraste? ¿Cómo te atendieron? ¿Lo recomendarías?')} />
        <p className="mt-1 text-right text-xs text-pizarra">{comment.length}/1500</p>
      </div>
      <div>
        <p className="label">Fotos (opcional, hasta {MAX_FOTOS})</p>
        <div className="flex flex-wrap gap-3">
          {fotos.map((f, i) => (
            <div key={f.url} className="relative h-20 w-20 overflow-hidden rounded-xl ring-1 ring-selva-900/10">
              <img src={f.url} alt={`Foto ${i + 1} seleccionada`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setFotos((p) => p.filter((x) => x !== f))} className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-white/95 shadow" aria-label={t('Quitar foto {p0}', { p0: i + 1 })}>
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-selva-900/20 text-pizarra transition hover:border-naranja-500 hover:text-naranja-700">
              <Camera className="h-6 w-6" aria-hidden />
              <span className="sr-only">Agregar fotos</span>
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => agregar(e.target.files)} />
            </label>
          )}
        </div>
        <p className="mt-1 text-xs text-pizarra">{t('JPG, PNG o WebP de máximo 5 MB. Quitamos la ubicación GPS de las fotos.')}</p>
      </div>
      {error && <p role="alert" className="text-sm text-coral-600">{error}</p>}
      <button type="submit" className="btn-primary" disabled={enviando}>{enviando ? t('Publicando…') : t('Publicar reseña')}</button>
    </form>
  );
}
