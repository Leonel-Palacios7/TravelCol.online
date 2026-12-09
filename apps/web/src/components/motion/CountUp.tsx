'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Cifra que cuenta desde 0 hasta `valor` cuando entra en pantalla. Sin JavaScript o con
 * «reducir movimiento» muestra el número final directamente (el valor real va en el HTML).
 */
export function CountUp({ valor, duracion = 1400, className }: { valor: number; duracion?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [mostrado, setMostrado] = useState(valor);
  useEffect(() => {
    const el = ref.current;
    if (!el || valor <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      obs.disconnect();
      const inicio = performance.now();
      const paso = (t: number) => {
        const p = Math.min(1, (t - inicio) / duracion);
        setMostrado(Math.round(valor * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame((t) => {
        setMostrado(0);
        paso(t);
      });
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [valor, duracion]);
  return <span ref={ref} className={className}>{mostrado.toLocaleString('es-CO')}</span>;
}
