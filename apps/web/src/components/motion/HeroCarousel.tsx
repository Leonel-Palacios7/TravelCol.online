'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Foto as FotoDatos } from '@/lib/fotos';
import { Foto } from '@/components/ui/Foto';
import { cn } from '@/lib/cn';

export interface Diapositiva {
  foto: FotoDatos;
  /** Texto corto que se muestra como etiqueta del lugar. */
  titulo: string;
}

const INTERVALO = 6500;

/**
 * Carrusel de fondo del héroe: fundido cruzado con acercamiento lento. Se pausa al pasar el mouse por
 * sus controles, al enfocarlos, cuando la pestaña no está visible y con "reducir movimiento".
 * Solo se montan las fotos ya vistas y la siguiente, para no descargar todo de golpe.
 */
export function HeroCarousel({ slides }: { slides: Diapositiva[] }) {
  const tr = useTr();
  const [actual, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [manual, setManual] = useState(false);
  const [montadas, setMontadas] = useState<Set<number>>(() => new Set([0, 1 % slides.length]));
  const total = slides.length;

  const ir = useCallback(
    (i: number) => {
      const n = (i + total) % total;
      setActual(n);
      setMontadas((m) => new Set(m).add(n).add((n + 1) % total));
    },
    [total],
  );


  useEffect(() => {
    if (pausado || manual || total < 2) return;
    // Con "reducir movimiento" no hay avance automático; los controles siguen disponibles.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => {
      if (document.visibilityState === 'visible') ir(actual + 1);
    }, INTERVALO);
    return () => clearTimeout(t);
  }, [actual, pausado, manual, total, ir]);

  return (
    <>
      <div
        id="carrusel-heroe"
        className="absolute inset-0 -z-10 overflow-hidden"
        role="region"
        aria-roledescription={tr("carrusel", "carousel")}
        aria-label={tr("Paisajes de Villeta, Sasaima y La Vega", "Landscapes of Villeta, Sasaima and La Vega")}
      >
        {slides.map((s, i) => (
          <div
            key={s.foto.id}
            role="group"
            aria-roledescription={tr("diapositiva", "slide")}
            aria-label={tr(`${i + 1} de ${total}: ${s.titulo}`, `${i + 1} of ${total}: ${s.titulo}`)}
            aria-hidden={i !== actual}
            className={cn(
              'absolute inset-0 transition-opacity duration-[1400ms] ease-in-out',
              i === actual ? 'opacity-100' : 'opacity-0',
            )}
          >
            {montadas.has(i) && (
              <Foto
                foto={s.foto}
                sizes="100vw"
                prioridad={i === 0}
                className={cn(i === actual && 'animate-acercamiento')}
              />
            )}
          </div>
        ))}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-selva-950/70 via-selva-950/35 to-selva-950/80"
          aria-hidden
        />
      </div>

      {total > 1 && (
        <div
          className="container-tc pointer-events-none absolute inset-x-0 top-22 z-10 flex items-center justify-end gap-3 sm:top-24"
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
          onFocusCapture={() => setPausado(true)}
          onBlurCapture={() => setPausado(false)}
        >
          <p
            className="hidden rounded-full bg-black/25 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur sm:block"
            aria-live="polite"
          >
            {slides[actual]!.titulo}
          </p>
          <div
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-black/25 p-1 backdrop-blur"
            role="group"
            aria-label={tr("Controles del carrusel", "Carousel controls")}
            aria-controls="carrusel-heroe"
          >
            <button
              type="button"
              onClick={() => ir(actual - 1)}
              className="grid h-8 w-8 place-items-center rounded-full text-white transition hover:bg-white/20"
              aria-label={tr("Foto anterior", "Previous photo")}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            {slides.map((s, i) => (
              <button
                key={s.foto.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={tr(`Ver foto ${i + 1}: ${s.titulo}`, `View photo ${i + 1}: ${s.titulo}`)}
                aria-current={i === actual}
                className={cn(
                  'h-2 rounded-full transition-all duration-500',
                  i === actual ? 'w-6 bg-naranja-400' : 'w-2 bg-white/60 hover:bg-white',
                )}
              />
            ))}
            <button
              type="button"
              onClick={() => ir(actual + 1)}
              className="grid h-8 w-8 place-items-center rounded-full text-white transition hover:bg-white/20"
              aria-label={tr("Foto siguiente", "Next photo")}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setManual((m) => !m)}
              className="grid h-8 w-8 place-items-center rounded-full text-white transition hover:bg-white/20"
              aria-label={manual ? tr('Reanudar carrusel', 'Resume carousel') : tr("Pausar carrusel", "Pause carousel")}
            >
              {manual ? (
                <Play className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden />
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
