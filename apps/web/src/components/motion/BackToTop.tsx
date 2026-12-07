'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/cn';

const R = 20;
const C = 2 * Math.PI * R;

/** Botón "volver arriba": aparece al bajar y su anillo muestra cuánto se ha recorrido de la página. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [progreso, setProgreso] = useState(0);

  useEffect(() => {
    let frame = 0;
    const medir = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(window.scrollY > 600);
      setProgreso(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={() => {
        const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' });
        document.getElementById('contenido')?.focus({ preventScroll: true });
      }}
      className={cn(
        'group fixed right-4 bottom-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-naranja-500 text-tinta shadow-suave transition-all duration-500 ease-[var(--ease-viaje)] hover:-translate-y-1 hover:bg-naranja-400 focus-visible:ring-4 focus-visible:ring-miel-300 focus-visible:outline-none sm:right-6 sm:bottom-6',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0',
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={R} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
        <circle cx="24" cy="24" r={R} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progreso)} />
      </svg>
      <ArrowUp className="h-5 w-5 transition-transform group-hover:-translate-y-0.5" aria-hidden />
    </button>
  );
}
