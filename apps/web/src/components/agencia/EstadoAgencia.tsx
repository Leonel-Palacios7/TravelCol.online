import { AGENCY_STATUS_LABELS, type AgencyOrderStatus } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

const TONO: Record<AgencyOrderStatus, string> = {
  REQUESTED: 'bg-miel-100 text-[#7a5600]',
  QUOTED: 'bg-anil-100 text-anil-700',
  PAID: 'bg-naranja-100 text-naranja-800',
  DELIVERED: 'bg-selva-100 text-selva-800',
  CANCELLED: 'bg-red-50 text-coral-600',
};

/** Estado de un pedido de la agencia digital. */
export function EstadoAgencia({ status, idioma }: { status: AgencyOrderStatus; idioma: 'es' | 'en' }) {
  const [es, en] = AGENCY_STATUS_LABELS[status];
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', TONO[status])} data-testid="estado-agencia">{idioma === 'en' ? en : es}</span>;
}
