'use client';

import { useEffect, useRef, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Botón "volver arriba": baldosa verde selva con relieve leve, flecha naranja, inclinación suave
 * con el puntero y marco naranja que se llena con el progreso de lectura. Aparece al bajar
 * más de 600 px. Respeta "reducir movimiento" (sin inclinación ni desplazamiento suave).
 */
export function BackToTop() {
  const tr = useTr();
  const [visible, setVisible] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [despegando, setDespegando] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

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

  const inclinar = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = boton.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 10).toFixed(1)}deg`);
    el.style.setProperty('--ry', `${(x * 10).toFixed(1)}deg`);
    el.style.setProperty('--lx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--ly', `${(y + 0.5) * 100}%`);
  };
  const soltar = () => {
    const el = boton.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.removeProperty('--lx');
    el.style.removeProperty('--ly');
  };

  return (
    <div className={cn('boton-3d-escena fixed right-4 bottom-5 z-40 sm:right-7 sm:bottom-7', visible ? 'is-on' : 'is-off')} aria-hidden={!visible}>
      <span className="boton-3d-sombra" aria-hidden />
      <button
        ref={boton}
        type="button"
        aria-label={tr("Volver arriba", "Back to top")}
        title={tr("Volver arriba", "Back to top")}
        tabIndex={visible ? 0 : -1}
        onPointerMove={inclinar}
        onPointerLeave={soltar}
        onClick={() => {
          const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          setDespegando(true);
          window.setTimeout(() => setDespegando(false), 700);
          window.scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' });
          document.getElementById('contenido')?.focus({ preventScroll: true });
        }}
        className={cn('boton-3d group', despegando && 'despega')}
        style={{ '--progreso': progreso } as React.CSSProperties}
      >
        <span className="boton-3d-anillo" aria-hidden />
        <span className="boton-3d-cara" aria-hidden>
          <ArrowUp className="boton-3d-flecha h-6 w-6" strokeWidth={2.6} />
        </span>
        <span className="boton-3d-texto" aria-hidden>{Math.round(progreso * 100)}%</span>
      </button>
    </div>
  );
}
