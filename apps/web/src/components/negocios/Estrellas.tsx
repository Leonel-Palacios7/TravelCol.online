'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTr } from '@/lib/i18n/cliente';

/** Calificación de 0 a 5 con estrellas (medias estrellas incluidas). */
export function Estrellas({ valor, className, tam = 'h-4 w-4' }: { valor: number; className?: string; tam?: string }) {
  const tr = useTr();
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={tr(`${valor.toFixed(1)} de 5 estrellas`, `${valor.toFixed(1)} out of 5 stars`)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const relleno = Math.max(0, Math.min(1, valor - (n - 1)));
        return (
          <span key={n} className={cn('relative inline-block', tam)} aria-hidden>
            <Star className={cn('absolute inset-0 text-miel-500/35', tam)} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${relleno * 100}%` }}>
              <Star className={cn('fill-miel-500 text-miel-500', tam)} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** "4.5 (12 reseñas)" o "Sin reseñas aún". */
export function ResumenCalificacion({ rating, className }: { rating?: { avg: number; count: number } | null; className?: string }) {
  const tr = useTr();
  if (!rating?.count) return <span className={cn('text-xs text-pizarra', className)}>{tr("Sin reseñas aún", "No reviews yet")}</span>;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-pizarra', className)}>
      <Estrellas valor={rating.avg} tam="h-3.5 w-3.5" />
      <span className="font-semibold text-selva-900">{rating.avg.toFixed(1)}</span>
      <span>({rating.count} {rating.count === 1 ? tr("reseña", "review") : tr("reseñas", "reviews")})</span>
    </span>
  );
}
