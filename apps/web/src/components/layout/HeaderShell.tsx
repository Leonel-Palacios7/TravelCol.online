'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Barra de navegación fija. En el inicio (overlay) empieza transparente sobre la foto y, al bajar,
 * toma un fondo selva sólido con desenfoque; en el resto del sitio es clara y gana sombra.
 * Al desplazarse muestra una línea naranja con el progreso de lectura de la página.
 */
export function HeaderShell({ overlay, children }: { overlay: boolean; children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      barra.current?.style.setProperty('transform', `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <header
      data-scrolled={scrolled || undefined}
      className={cn(
        'top-0 z-40 transition-[background-color,box-shadow,backdrop-filter,border-color] duration-500 ease-[var(--ease-viaje)]',
        overlay
          ? cn(
              'fixed inset-x-0 border-b',
              scrolled
                ? 'border-white/10 bg-selva-950/95 shadow-[0_10px_30px_-12px_rgb(10_30_28/0.55)] backdrop-blur-xl backdrop-saturate-150'
                : 'border-transparent bg-transparent',
            )
          : cn(
              'sticky border-b backdrop-blur-xl backdrop-saturate-150',
              scrolled ? 'border-naranja-100 bg-crema/95 shadow-[0_10px_30px_-14px_rgb(23_64_60/0.25)]' : 'border-naranja-100/70 bg-crema/85',
            ),
      )}
    >
      {children}
      {/* Progreso de lectura: solo visible al desplazarse. */}
      <div
        aria-hidden
        className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-[3px] transition-opacity duration-300', scrolled ? 'opacity-100' : 'opacity-0')}
      >
        <div
          ref={barra}
          className="h-full origin-left rounded-r-full bg-gradient-to-r from-naranja-500 via-naranja-400 to-miel-400 motion-safe:transition-transform motion-safe:duration-150"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </header>
  );
}
