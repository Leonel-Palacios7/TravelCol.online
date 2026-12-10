'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid2X2, X } from 'lucide-react';
import { Foto } from '@/components/ui/Foto';
import type { Foto as FotoDatos } from '@/lib/fotos';
import { cn } from '@/lib/cn';

/**
 * Galería del negocio: mosaico (1 grande + 4) y visor a pantalla completa con flechas, teclado
 * (← → Esc), deslizamiento en el celular y miniaturas. Mientras el negocio no suba fotos propias
 * se muestran fotos de referencia de su categoría y del municipio, y se dice así.
 */
export function GaleriaNegocio({ fotos, nombre, className }: { fotos: FotoDatos[]; nombre: string; className?: string }) {
  const t = useT();
  const [abierta, setAbierta] = useState<number | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const toque = useRef<number | null>(null);
  const total = fotos.length;

  const abrir = (i: number) => { setAbierta(i); dialogo.current?.showModal(); };
  const mover = useCallback((d: number) => setAbierta((i) => (i == null ? i : (i + d + total) % total)), [total]);

  useEffect(() => {
    if (abierta == null) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') mover(1);
      if (e.key === 'ArrowLeft') mover(-1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierta, mover]);

  if (total < 2) return null;
  const mosaico = fotos.slice(0, 5);
  const actual = abierta != null ? fotos[abierta] : null;

  return (
    <section aria-label={t('Fotos de {p0}', { p0: nombre })} className={className}>
      <div className="relative">
        <ul className="grid h-[19rem] grid-cols-2 grid-rows-2 gap-2 overflow-hidden rounded-3xl sm:h-[26rem] sm:grid-cols-4">
          {mosaico.map((f, i) => (
            <li key={f.id} className={cn('relative bg-selva-50', i === 0 ? 'col-span-2 row-span-2' : i > 2 ? 'hidden sm:block' : '')}>
              <button type="button" onClick={() => abrir(i)} className="group absolute inset-0 overflow-hidden focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-miel-300" aria-label={t('Ampliar foto {p0} de {p1}: {p2}', { p0: i + 1, p1: total, p2: f.alt })}>
                <Foto
                  foto={f}
                  sizes={i === 0 ? '(min-width: 1024px) 640px, 100vw' : '(min-width: 1024px) 320px, 50vw'}
                  prioridad={i === 0}
                  className="transition duration-700 ease-[var(--ease-viaje)] group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-selva-950/0 transition group-hover:bg-selva-950/10" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => abrir(0)} className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-selva-900 shadow-md ring-1 ring-selva-900/10 backdrop-blur transition hover:bg-white">
          <Grid2X2 className="h-4 w-4" aria-hidden />{t('Ver las {n} fotos', { n: total })}
        </button>
      </div>
      <p className="mt-2 text-xs text-pizarra">{t('Fotos de referencia de la categoría y del municipio. Fotos: Unsplash (ver créditos).')}</p>

      <dialog
        ref={dialogo}
        onClose={() => setAbierta(null)}
        aria-label={t('Fotos de {p0}', { p0: nombre })}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-selva-950/95 p-0 text-white backdrop:bg-selva-950/80"
      >
        {actual && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <p className="text-sm text-white/80">{abierta! + 1} / {total}</p>
              <button type="button" onClick={() => dialogo.current?.close()} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={t('Cerrar galería')}>
                <X className="h-6 w-6" aria-hidden />
              </button>
            </div>
            <div
              className="relative flex-1"
              onTouchStart={(e) => { toque.current = e.touches[0]?.clientX ?? null; }}
              onTouchEnd={(e) => {
                const x0 = toque.current;
                const x1 = e.changedTouches[0]?.clientX;
                if (x0 != null && x1 != null && Math.abs(x1 - x0) > 40) mover(x1 < x0 ? 1 : -1);
                toque.current = null;
              }}
            >
              <div className="absolute inset-x-4 inset-y-0 sm:inset-x-20">
                <Foto key={actual.id} foto={actual} sizes="100vw" className="object-contain!" />
              </div>
              <button type="button" onClick={() => mover(-1)} className="absolute top-1/2 left-2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-5" aria-label={t('Foto anterior')}>
                <ChevronLeft className="h-6 w-6" aria-hidden />
              </button>
              <button type="button" onClick={() => mover(1)} className="absolute top-1/2 right-2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-5" aria-label={t('Foto siguiente')}>
                <ChevronRight className="h-6 w-6" aria-hidden />
              </button>
            </div>
            <p className="px-4 pt-3 text-center text-sm text-white/85">{t(actual.alt)} · <span className="text-white/60">{t('Foto: {autor}', { autor: actual.autor })}</span></p>
            <ul className="flex justify-center gap-2 overflow-x-auto px-4 py-4">
              {fotos.map((f, i) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setAbierta(i)}
                    aria-label={t('Ver foto {p0}', { p0: i + 1 })}
                    aria-current={i === abierta}
                    className={cn('relative block h-14 w-20 overflow-hidden rounded-lg ring-2 transition', i === abierta ? 'ring-naranja-400' : 'opacity-60 ring-transparent hover:opacity-100')}
                  >
                    <Foto foto={f} sizes="80px" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </section>
  );
}
