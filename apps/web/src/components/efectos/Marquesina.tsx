import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cinta que se desplaza sin fin (CSS). Se detiene al pasar el ratón y con «reducir movimiento». */
export function Marquesina({ children, className, lenta }: { children: ReactNode; className?: string; lenta?: boolean }) {
  return (
    <div className={cn('marquesina', lenta && 'marquesina-lenta', className)}>
      <div className="marquesina-pista">{children}</div>
      <div className="marquesina-pista" aria-hidden>{children}</div>
    </div>
  );
}
