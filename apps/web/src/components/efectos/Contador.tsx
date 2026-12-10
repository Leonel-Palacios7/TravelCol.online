'use client';
import { useEffect, useRef, useState } from 'react';
import { useIdioma } from '@/components/preferencias/Preferencias';

/**
 * Número que sube hasta su valor cuando entra en pantalla. El HTML del servidor ya trae el valor
 * final (sirve sin JavaScript y para buscadores); con «reducir movimiento» no se anima.
 */
export function Contador({ valor, prefijo = '', sufijo = '', duracion = 1400, className }: { valor: number; prefijo?: string; sufijo?: string; duracion?: number; className?: string }) {
  const idioma = useIdioma();
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(valor);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const paso = (ahora: number) => {
        const p = Math.min(1, (ahora - t0) / duracion);
        setN(Math.round(valor * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(paso);
      };
      setN(0);
      raf = requestAnimationFrame(paso);
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(raf); };
  }, [valor, duracion]);
  return (
    <span ref={ref} className={className}>
      <span aria-hidden>{prefijo}{n.toLocaleString(idioma === 'en' ? 'en-US' : 'es-CO')}{sufijo}</span>
      <span className="sr-only">{prefijo}{valor.toLocaleString(idioma === 'en' ? 'en-US' : 'es-CO')}{sufijo}</span>
    </span>
  );
}
