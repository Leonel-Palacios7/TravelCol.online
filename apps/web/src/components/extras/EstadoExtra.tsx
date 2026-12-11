import { EXTRA_STATUS_LABELS, type ExtraStatus } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

const TONO: Record<ExtraStatus, string> = {
  PENDING_PAYMENT: 'bg-miel-100 text-[#7a5600]',
  PAID: 'bg-selva-100 text-selva-800',
  CANCELLED: 'bg-red-50 text-coral-600',
};

/** Estado de un extra a la carta. Si está pagado y ya terminó, dice «Terminado». */
export function EstadoExtra({ status, endsAt, idioma, ahora }: { status: ExtraStatus; endsAt: string; idioma: 'es' | 'en'; ahora: number }) {
  const terminado = status === 'PAID' && new Date(endsAt).getTime() < ahora;
  const [es, en] = terminado ? ['Terminado', 'Finished'] : EXTRA_STATUS_LABELS[status];
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', terminado ? 'bg-arena text-pizarra' : TONO[status])} data-testid="estado-extra">{idioma === 'en' ? en : es}</span>;
}
