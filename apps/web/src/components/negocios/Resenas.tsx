'use client';

import { BedDouble } from 'lucide-react';
import { useTr, useIdioma } from '@/lib/i18n/cliente';
import type { BusinessReviewPage } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { Foto } from '../ui/Foto';
import { Estrellas } from './Estrellas';

/** Resumen (promedio y distribución) y lista de reseñas publicadas de un negocio. */
export function Resenas({ data, rating }: { data: BusinessReviewPage; rating: { avg: number; count: number } }) {
  const max = Math.max(1, ...Object.values(data.distribution));
  const tr = useTr();
  const idioma = useIdioma();
  return (
    <div className="space-y-6">
      {rating.count > 0 && (
        <div className="flex flex-col gap-6 rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 sm:flex-row sm:items-center">
          <div className="text-center sm:w-40">
            <p className="text-5xl font-bold text-selva-900">{rating.avg.toFixed(1)}</p>
            <Estrellas valor={rating.avg} className="mt-1" />
            <p className="mt-1 text-xs text-pizarra">{rating.count} {tr(rating.count === 1 ? 'reseña' : 'reseñas', rating.count === 1 ? 'review' : 'reviews')}</p>
          </div>
          <ul className="flex-1 space-y-1.5" aria-label={tr("Distribución de calificaciones", "Rating distribution")}>
            {[5, 4, 3, 2, 1].map((n) => {
              const c = data.distribution[String(n)] ?? 0;
              return (
                <li key={n} className="flex items-center gap-3 text-xs">
                  <span className="w-16 shrink-0 whitespace-nowrap text-pizarra">{n} {tr(n === 1 ? 'estrella' : 'estrellas', n === 1 ? 'star' : 'stars')}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-arena">
                    <span className="block h-full rounded-full bg-miel-500 transition-[width] duration-700" style={{ width: `${(c / max) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right text-pizarra">{c}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {data.items.length ? (
        <ul className="space-y-4">
          {data.items.map((r) => (
            <li key={r.id} className="reveal rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5" data-testid="resena">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-naranja-200 to-miel-100 font-bold text-selva-900" aria-hidden>
                  {r.author[0]}
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-x-2 font-semibold text-selva-900">
                    {r.author}
                    {r.stayed && <span className="inline-flex items-center gap-1 rounded-full bg-selva-50 px-2 py-0.5 text-[11px] font-semibold text-selva-900 ring-1 ring-selva-900/10"><BedDouble className="h-3 w-3" aria-hidden />{tr("Se hospedó aquí", "Stayed here")}</span>}
                  </p>
                  <p className="text-xs text-pizarra">{formatDate(r.createdAt, idioma)}</p>
                </div>
                <Estrellas valor={r.rating} className="ml-auto" />
              </div>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-tinta/90">{r.comment}</p>
              {r.photos.length > 0 && (
                <ul className="mt-3 flex gap-2" aria-label={tr("Fotos de la reseña", "Review photos")}>
                  {r.photos.map((p, i) => (
                    <li key={p.id}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="relative block h-24 w-24 overflow-hidden rounded-xl ring-1 ring-selva-900/10 transition hover:scale-105 sm:h-28 sm:w-28">
                        <Foto src={p.url} alt={tr(`Foto ${i + 1} de la reseña de ${r.author}`, `Photo ${i + 1} from ${r.author}’s review`)} sizes="112px" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl2 bg-arena p-6 text-center text-sm text-pizarra">{tr("Aún no hay reseñas. ¡Sé el primero en contar tu experiencia!", "No reviews yet. Be the first to share your experience!")}</p>
      )}
    </div>
  );
}
