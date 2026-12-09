'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { Foto } from '@/components/ui/Foto';
import type { MediaItem } from '@/lib/types';
import { cn } from '@/lib/cn';

/**
 * Galería del negocio o de una habitación, estilo portales de viaje: mosaico con la portada grande
 * y visor a pantalla completa (teclado ← → y Esc). Sin dependencias externas.
 */
export function GaleriaFotos({ fotos, titulo, compacta = false, className }: { fotos: MediaItem[]; titulo: string; compacta?: boolean; className?: string }) {
  const [abierta, setAbierta] = useState<number | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierta !== null && !d.open) d.showModal();
    if (abierta === null && d.open) d.close();
  }, [abierta]);

  if (!fotos.length) return null;
  const mover = (paso: number) => setAbierta((i) => (i === null ? i : (i + paso + fotos.length) % fotos.length));
  const visibles = fotos.slice(0, compacta ? 3 : 5);
  const actual = abierta === null ? null : fotos[abierta];

  return (
    <div className={className}>
      <div
        className={cn(
          'grid gap-2 overflow-hidden rounded-2xl',
          compacta ? 'h-40 grid-cols-3' : 'h-64 grid-cols-2 sm:h-80 sm:grid-cols-4 sm:grid-rows-2',
        )}
        data-testid="galeria-fotos"
      >
        {visibles.map((f, i) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setAbierta(i)}
            className={cn(
              'group relative overflow-hidden bg-selva-50 focus-visible:outline-2 focus-visible:outline-naranja-500',
              !compacta && i === 0 && 'col-span-2 row-span-2',
              !compacta && i > 2 && 'hidden sm:block',
            )}
            aria-label={`Ver foto ${i + 1} de ${fotos.length}: ${f.alt}`}
          >
            <Foto src={f.url} alt={f.alt} sizes={i === 0 && !compacta ? '(min-width: 640px) 50vw, 100vw' : '(min-width: 640px) 25vw, 50vw'} className="transition-transform duration-500 group-hover:scale-105" />
            {i === visibles.length - 1 && fotos.length > visibles.length && (
              <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-selva-950/55 text-sm font-semibold text-white">
                <Images className="h-4 w-4" aria-hidden />+{fotos.length - visibles.length} fotos
              </span>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={dialogo}
        onClose={() => setAbierta(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); }}
        className="m-auto h-[min(90vh,820px)] w-[min(96vw,1200px)] max-w-none overflow-hidden rounded-2xl bg-selva-950 p-0 text-white backdrop:bg-selva-950/85"
        aria-label={`Fotos de ${titulo}`}
      >
        {actual && (
          <div className="relative flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <p className="truncate"><span className="font-semibold">{titulo}</span> · {(abierta ?? 0) + 1} / {fotos.length}</p>
              <button type="button" onClick={() => setAbierta(null)} className="rounded-full p-2 hover:bg-white/10" aria-label="Cerrar galería"><X className="h-5 w-5" /></button>
            </div>
            <div className="relative flex-1">
              <Foto src={actual.url} alt={actual.alt} sizes="96vw" className="!object-contain" />
              {fotos.length > 1 && (
                <>
                  <button type="button" onClick={() => mover(-1)} className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-white/90 p-2 text-selva-900 shadow hover:bg-white" aria-label="Foto anterior"><ChevronLeft className="h-5 w-5" /></button>
                  <button type="button" onClick={() => mover(1)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-white/90 p-2 text-selva-900 shadow hover:bg-white" aria-label="Foto siguiente"><ChevronRight className="h-5 w-5" /></button>
                </>
              )}
            </div>
            <p className="px-4 py-3 text-xs text-white/75">{actual.alt}{actual.credit ? ` · ${actual.credit}` : ''}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}
