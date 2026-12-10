'use client';

import Image from 'next/image';
import { useState } from 'react';
import { esFotoRemota, fotoUrl, type Foto as FotoDatos } from '@/lib/fotos';
import { cn } from '@/lib/cn';
import { useTr } from '@/lib/i18n/cliente';

interface Props {
  /** Foto del catálogo (src/lib/fotos.ts) o URL de una imagen propia (/api/v1/media/…, /illustrations/…). */
  foto?: FotoDatos;
  src?: string;
  alt?: string;
  /** Tamaños CSS para que el optimizador elija la variante correcta (p. ej. "(min-width: 1024px) 33vw, 100vw"). */
  sizes: string;
  className?: string;
  /** Para la imagen principal de la página (LCP): se precarga con prioridad alta. */
  prioridad?: boolean;
}

/**
 * Imagen responsiva. Las fotos de Unsplash pasan por next/image (AVIF/WebP, srcset, carga diferida);
 * las imágenes subidas por proveedores y las ilustraciones SVG se sirven tal cual.
 * Siempre ocupa todo su contenedor (fill): el contenedor define el tamaño y la proporción.
 *
 * Si la imagen no carga (sin conexión, foto retirada, archivo borrado) se muestra un respaldo con los
 * colores de la marca en lugar del ícono de imagen rota del navegador.
 */
export function Foto({ foto, src, alt, sizes, className, prioridad = false }: Props) {
  const url = foto ? fotoUrl(foto) : (src ?? '');
  const tr = useTr();
  const texto = alt ?? (foto ? tr(foto.alt, foto.altEn ?? foto.alt) : '');
  const clases = cn('object-cover', className);
  const [fallo, setFallo] = useState<string | null>(null);

  if (!url || fallo === url) return <FotoRespaldo texto={texto} />;

  if (foto || esFotoRemota(url)) {
    return (
      <Image
        src={url}
        alt={texto}
        fill
        sizes={sizes}
        className={clases}
        preload={prioridad}
        fetchPriority={prioridad ? 'high' : undefined}
        loading={prioridad ? 'eager' : 'lazy'}
        onError={() => setFallo(url)}
      />
    );
  }
  return (
    // Imágenes propias (almacenamiento de la API o SVG): sin optimizador.
    <img
      src={url}
      alt={texto}
      loading={prioridad ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('absolute inset-0 h-full w-full', clases)}
      onError={() => setFallo(url)}
      // Si falló antes de que React se hidratara, el evento se perdió: se revisa al montar.
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) setFallo(url); }}
    />
  );
}

/** Respaldo sobrio: degradado crema/durazno con curvas de nivel y un sol, en los tonos institucionales. */
export function FotoRespaldo({ texto }: { texto?: string }) {
  return (
    <div
      role={texto ? 'img' : undefined}
      aria-label={texto || undefined}
      aria-hidden={texto ? undefined : true}
      data-testid="foto-respaldo"
      className="foto-respaldo absolute inset-0 overflow-hidden bg-gradient-to-br from-crema via-arena to-naranja-100"
    >
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
        <g fill="none" stroke="#1f4a45" strokeOpacity="0.12" strokeWidth="1.5">
          <path d="M-10 230 C 80 180, 160 200, 230 150 S 350 90, 420 120" />
          <path d="M-10 260 C 90 210, 180 235, 250 185 S 360 130, 420 150" />
          <path d="M-10 290 C 100 245, 200 265, 270 220 S 370 170, 420 185" />
        </g>
        <circle cx="290" cy="95" r="28" fill="#f28c38" fillOpacity="0.28" />
        <path d="M120 240 L 190 150 L 240 205 L 275 170 L 340 240 Z" fill="#1f4a45" fillOpacity="0.14" />
      </svg>
    </div>
  );
}
