'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/cn';

const R = 29;
const C = 2 * Math.PI * R;

/**
 * Botón "volver arriba" en 3D (estilos en globals.css, bloque .subir-3d): aparece al bajar, se
 * inclina siguiendo el puntero, se hunde al pulsarlo y su anillo muestra cuánto se ha recorrido.
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);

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

  // Inclinación 3D según dónde está el puntero sobre el botón (solo con ratón o lápiz).
  const inclinar = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--ry', `${x * 36}deg`);
    ref.current.style.setProperty('--rx', `${-y * 36}deg`);
  };
  const enderezar = () => {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      data-visible={visible}
      onPointerMove={inclinar}
      onPointerLeave={enderezar}
      onClick={() => {
        const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' });
        document.getElementById('contenido')?.focus({ preventScroll: true });
      }}
      className={cn(
        'subir-3d fixed right-5 bottom-6 z-40 h-14 w-14 rounded-full text-tinta transition-[opacity,translate] duration-500 ease-[var(--ease-viaje)] focus-visible:ring-4 focus-visible:ring-miel-300 focus-visible:outline-none sm:right-7 sm:bottom-8',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-10 opacity-0',
      )}
    >
      <span className="subir-3d__sombra" aria-hidden />
      <span className="subir-3d__cuerpo">
        <svg viewBox="0 0 64 64" className="subir-3d__anillo" aria-hidden>
          <defs>
            <linearGradient id="subir-anillo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe29a" />
              <stop offset="100%" stopColor="#c2561a" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r={R} fill="none" stroke="#2a1e17" strokeOpacity="0.12" strokeWidth="3" />
          <circle
            cx="32"
            cy="32"
            r={R}
            fill="none"
            stroke="url(#subir-anillo)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progreso)}
            style={{ transition: 'stroke-dashoffset 0.2s linear' }}
          />
        </svg>
        <ArrowUp className="subir-3d__flecha h-6 w-6" strokeWidth={2.75} aria-hidden />
      </span>
    </button>
  );
}
