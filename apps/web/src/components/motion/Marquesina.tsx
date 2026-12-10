import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Cinta que se desplaza sin fin (CSS puro). Se pausa al pasar el mouse o con el foco del teclado, y
 * con «reducir movimiento» queda quieta y se puede desplazar a mano. El duplicado va oculto para
 * lectores de pantalla.
 */
export function Marquesina({ children, className, etiqueta, segundos = 40 }: { children: ReactNode; className?: string; etiqueta: string; segundos?: number }) {
  return (
    <div className={cn('marquesina group/marq relative overflow-hidden', className)} style={{ '--marq-dur': `${segundos}s` } as React.CSSProperties} role="region" aria-label={etiqueta}>
      <div className="marquesina-pista flex w-max gap-3">
        <div className="flex shrink-0 gap-3">{children}</div>
        <div className="flex shrink-0 gap-3" aria-hidden inert>{children}</div>
      </div>
    </div>
  );
}
