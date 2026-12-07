import Image from 'next/image';
import { cn } from '@/lib/cn';
import type { Foto as FotoData } from '@/lib/fotos';

/**
 * Fotografía optimizada (AVIF/WebP, tamaños responsivos, carga diferida) con crédito opcional.
 * Usa `fill`: el contenedor define el tamaño (aspect-ratio o alto explícito).
 */
export function Foto({
  foto, sizes, className, imgClassName, preload = false, credito = false, alt,
}: {
  foto: FotoData;
  sizes: string;
  className?: string;
  imgClassName?: string;
  /** Solo para la imagen principal visible al cargar (LCP). */
  preload?: boolean;
  credito?: boolean;
  /** Texto alternativo; usa '' si la foto es decorativa. */
  alt?: string;
}) {
  return (
    <div className={cn('relative overflow-hidden bg-ciruela-100', className)}>
      <Image
        src={foto.src}
        alt={alt ?? foto.alt}
        fill
        sizes={sizes}
        quality={60}
        // Next 16: para la imagen LCP se recomienda loading="eager" + fetchPriority="high" (no `preload`).
        fetchPriority={preload ? 'high' : 'auto'}
        loading={preload ? 'eager' : 'lazy'}
        className={cn('object-cover', imgClassName)}
      />
      {credito && (
        <a
          href={foto.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="absolute right-2 bottom-2 z-10 rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-white/90 backdrop-blur-sm transition-colors hover:bg-black/60"
        >
          Foto: {foto.autor} · {foto.fuente}
        </a>
      )}
    </div>
  );
}
