import { Percent } from 'lucide-react';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/cn';

const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' });

/** «Hasta 29 dic»: la vigencia siempre se informa (art. 33, Ley 1480 de 2011). */
export function hastaTexto(endsAt: string) {
  return `Hasta ${fechaCorta.format(new Date(endsAt)).replace('.', '')}`;
}

/** Insignia de descuento: «-25 %». */
export function InsigniaOferta({ percent, className }: { percent: number; className?: string }) {
  return (
    <span className={cn('insignia-oferta inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm', className)} data-testid="insignia-oferta">
      <Percent className="h-3 w-3" aria-hidden />
      <span>-{percent} %</span>
    </span>
  );
}

/** Precio antes de la oferta tachado, con texto accesible. */
export function PrecioAntes({ cop, className }: { cop: number; className?: string }) {
  return (
    <s className={cn('text-sm text-pizarra decoration-coral-600/70', className)}>
      <span className="sr-only">Antes </span>
      {formatCOP(cop)}
    </s>
  );
}
