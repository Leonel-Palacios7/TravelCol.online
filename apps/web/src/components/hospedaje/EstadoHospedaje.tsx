import { getTr } from '@/lib/i18n/server';
import { par, type Par } from '@/lib/i18n/idioma';
import { cn } from '@/lib/cn';

const ESTADOS: Record<string, { t: string | Par; c: string }> = {
  PENDING_PAYMENT: { t: par("Pendiente de pago", "Awaiting payment"), c: 'bg-miel-100 text-tinta' },
  CONFIRMED: { t: 'Confirmada', c: 'bg-selva-50 text-selva-900' },
  COMPLETED: { t: 'Completada', c: 'bg-anil-100 text-tinta' },
  CANCELLED: { t: 'Cancelada', c: 'bg-arena text-pizarra' },
  EXPIRED: { t: par("Vencida sin pago", "Expired without payment"), c: 'bg-arena text-pizarra' },
};

const EN: Record<string, string> = { CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

export async function EstadoHospedaje({ status, className }: { status: string; className?: string }) {
  const tr = await getTr();
  const e = ESTADOS[status] ?? { t: status, c: 'bg-arena text-pizarra' };
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', e.c, className)}>{typeof e.t === 'string' ? tr(e.t, EN[status] ?? e.t) : tr(e.t)}</span>;
}

/** "vie 12 dic" a partir de "AAAA-MM-DD" (día calendario, sin zona horaria). */
export const fechaCorta = (d: string, idioma: 'es' | 'en' = 'es') =>
  new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
