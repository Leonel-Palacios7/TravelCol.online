'use client';

import { useRef, type ReactNode } from 'react';
import { LazyMotion, domAnimation, m, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/cn';

/**
 * Envoltura de tarjeta con un foco de luz que sigue al cursor y una inclinación 3D suave (máx. 4°).
 * Solo actúa con mouse o lápiz; en celulares y con «reducir movimiento» la tarjeta queda quieta.
 */
export function TarjetaFoco({ children, className, inclinar = true }: { children: ReactNode; className?: string; inclinar?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const quieto = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [4, -4]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-4, 4]), { stiffness: 180, damping: 18 });
  const mover = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    px.set(x);
    py.set(y);
    ref.current.style.setProperty('--foco-x', `${x * 100}%`);
    ref.current.style.setProperty('--foco-y', `${y * 100}%`);
  };
  const salir = () => { px.set(0.5); py.set(0.5); };
  return (
    <LazyMotion features={domAnimation} strict>
    <m.div
      ref={ref}
      onPointerMove={mover}
      onPointerLeave={salir}
      style={inclinar && !quieto ? { rotateX: rx, rotateY: ry, transformPerspective: 900 } : undefined}
      className={cn('tarjeta-foco group/foco relative h-full', className)}
    >
      {children}
    </m.div>
    </LazyMotion>
  );
}
