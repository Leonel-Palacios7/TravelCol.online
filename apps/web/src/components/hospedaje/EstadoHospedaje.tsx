import { cn } from '@/lib/cn';

const ESTADOS: Record<string, { t: string; c: string }> = {
  PENDING_PAYMENT: { t: 'Pendiente de pago', c: 'bg-miel-100 text-tinta' },
  CONFIRMED: { t: 'Confirmada', c: 'bg-selva-50 text-selva-900' },
  COMPLETED: { t: 'Completada', c: 'bg-anil-100 text-tinta' },
  CANCELLED: { t: 'Cancelada', c: 'bg-arena text-pizarra' },
  EXPIRED: { t: 'Vencida sin pago', c: 'bg-arena text-pizarra' },
};

export function EstadoHospedaje({ status, className }: { status: string; className?: string }) {
  const e = ESTADOS[status] ?? { t: status, c: 'bg-arena text-pizarra' };
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', e.c, className)}>{e.t}</span>;
}

/** "vie 12 dic" a partir de "AAAA-MM-DD" (día calendario, sin zona horaria). */
export const fechaCorta = (d: string, idioma: 'es' | 'en' = 'es') =>
  new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
