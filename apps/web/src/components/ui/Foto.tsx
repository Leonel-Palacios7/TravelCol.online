import Image from 'next/image';
import { esFotoRemota, fotoUrl, type Foto as FotoDatos } from '@/lib/fotos';
import { cn } from '@/lib/cn';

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
 */
export function Foto({ foto, src, alt, sizes, className, prioridad = false }: Props) {
  const url = foto ? fotoUrl(foto) : (src ?? '');
  const texto = alt ?? foto?.alt ?? '';
  const clases = cn('object-cover', className);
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
      />
    );
  }
  return (
    // Imágenes propias (almacenamiento de la API o SVG): sin optimizador.
    <img src={url} alt={texto} loading={prioridad ? 'eager' : 'lazy'} decoding="async" className={cn('absolute inset-0 h-full w-full', clases)} />
  );
}
