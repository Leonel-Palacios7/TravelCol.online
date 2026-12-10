'use client';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Tarjeta con inclinación 3D y un foco de luz que sigue el puntero (solo con ratón;
 * en pantallas táctiles y con «reducir movimiento» queda quieta). Sin librerías.
 */
export function Inclinable({ children, className, grados = 7 }: { children: ReactNode; className?: string; grados?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const mover = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${((0.5 - y) * grados).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((x - 0.5) * grados).toFixed(2)}deg`);
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      el.dataset.activo = '1';
    });
  };
  const salir = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    delete el.dataset.activo;
  };
  return (
    <div ref={ref} onPointerMove={mover} onPointerLeave={salir} className={cn('inclinable', className)}>
      {children}
    </div>
  );
}
