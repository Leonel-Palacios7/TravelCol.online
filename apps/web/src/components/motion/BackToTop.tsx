'use client';

import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Botón "volver arriba": pastilla redondeada con relieve suave y anillo de progreso de lectura.
 * Aparece al bajar más de 600 px. Respeta "reducir movimiento" (sin desplazamiento suave).
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const t = useT();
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
    <div className={cn('subir fixed right-4 bottom-5 z-40 sm:right-7 sm:bottom-7', visible ? 'is-on' : 'is-off')} aria-hidden={!visible}>
      <button
        type="button"
        aria-label={t('Volver arriba')}
        title={t('Volver arriba · {p0} % leído', { p0: Math.round(progreso * 100) })}
        tabIndex={visible ? 0 : -1}
        onClick={() => {
          const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' });
          document.getElementById('contenido')?.focus({ preventScroll: true });
        }}
        className="subir-boton"
        style={{ '--progreso': progreso } as React.CSSProperties}
      >
        <ArrowUp className="subir-flecha h-5 w-5" strokeWidth={2.6} aria-hidden />
      </button>
    </div>
  );
}
