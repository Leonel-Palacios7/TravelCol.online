'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Barra de navegación fija. En el inicio (overlay) empieza transparente sobre la foto y, al bajar,
 * toma un fondo oscuro translúcido; en el resto del sitio es clara y gana sombra al desplazarse.
 */
export function HeaderShell({ overlay, children }: { overlay: boolean; children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header
      data-scrolled={scrolled || undefined}
      className={cn(
        'top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-[var(--ease-viaje)]',
        overlay
          ? cn('fixed inset-x-0', scrolled ? 'bg-selva-950/80 shadow-lg backdrop-blur-md' : 'bg-transparent')
          : cn('sticky border-b border-naranja-100 backdrop-blur-md', scrolled ? 'bg-crema/95 shadow-suave' : 'bg-crema/85'),
      )}
    >
      {children}
    </header>
  );
}
