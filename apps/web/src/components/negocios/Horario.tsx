'use client';

import { useSyncExternalStore } from 'react';
import { useIdioma } from '@/lib/i18n/cliente';
import { useTr } from '@/lib/i18n/cliente';
import { Clock } from 'lucide-react';
import { diaEnColombia, hoursTable, openStatus, type WeeklyHours } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

/**
 * Minuto actual compartido por todas las insignias de la página. En el servidor es null: el estado
 * "abierto/cerrado" depende de la hora del visitante, y las páginas se cachean, así que se calcula
 * solo en el navegador (sin desajustes de hidratación).
 */
let minuto = Math.floor(Date.now() / 60_000);
const oyentes = new Set<() => void>();
let reloj: ReturnType<typeof setInterval> | undefined;

function suscribir(cb: () => void) {
  oyentes.add(cb);
  if (!reloj) {
    reloj = setInterval(() => {
      const m = Math.floor(Date.now() / 60_000);
      if (m !== minuto) {
        minuto = m;
        oyentes.forEach((o) => o());
      }
    }, 15_000);
  }
  return () => {
    oyentes.delete(cb);
    if (!oyentes.size && reloj) {
      clearInterval(reloj);
      reloj = undefined;
    }
  };
}

export function useMinutoActual(): number | null {
  return useSyncExternalStore(suscribir, () => minuto, () => null);
}

/** "Abierto · cierra a las 8:00 p. m." / "Cerrado · abre mañana a las 7:00 a. m." */
export function OpenNowBadge({ hours, fallback, className }: { hours: WeeklyHours | null; fallback?: string | null; className?: string }) {
  const tr = useTr();
  const idioma = useIdioma();
  const m = useMinutoActual();
  if (!hours?.length) {
    return (
      <p className={cn('flex items-start gap-2 rounded-xl bg-arena px-3 py-2 text-xs text-pizarra', className)}>
        <Clock className="mt-px h-3.5 w-3.5 shrink-0 text-selva-600" aria-hidden />
        <span><span className="font-semibold">{tr('Horario: ', 'Hours: ')}</span>{fallback ?? tr("Consúltalo con el negocio", "Ask the business")}</span>
      </p>
    );
  }
  const st = m === null ? null : openStatus(hours, new Date(m * 60_000), idioma);
  return (
    <p
      className={cn(
        'flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition-colors',
        !st ? 'bg-arena text-pizarra' : st.open ? 'bg-selva-50 text-selva-900' : 'bg-coral-100 text-coral-600',
        className,
      )}
      data-testid="estado-horario"
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
        {st?.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-selva-500 opacity-60 motion-reduce:hidden" />}
        <span className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', !st ? 'bg-pizarra/40' : st.open ? 'bg-selva-500' : 'bg-coral-500')} />
      </span>
      <span className="font-semibold">{st ? st.label : tr("Consultando horario…", "Checking hours…")}</span>
    </p>
  );
}

/** Horario de lunes a domingo; resalta el día de hoy (hora de Colombia). */
export function HoursWeek({ hours }: { hours: WeeklyHours }) {
  const tr = useTr();
  const idioma = useIdioma();
  const m = useMinutoActual();
  const hoy = m === null ? null : diaEnColombia(new Date(m * 60_000));
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{tr("Horario de atención por día", "Opening hours by day")}</caption>
      <tbody>
        {hoursTable(hours, idioma).map((r) => (
          <tr key={r.day} className={cn('border-b border-selva-900/5 last:border-0', r.day === hoy && 'bg-naranja-50 font-semibold text-selva-900')} aria-current={r.day === hoy ? 'date' : undefined}>
            <th scope="row" className="py-2 pr-4 pl-2 text-left font-medium">
              {r.name}
              {r.day === hoy && <span className="ml-2 rounded-full bg-naranja-500 px-2 py-0.5 text-[10px] font-semibold text-tinta">{tr('Hoy', 'Today')}</span>}
            </th>
            <td className={cn('py-2 pr-2 text-right', (r.text === 'Cerrado' || r.text === 'Closed') && 'text-pizarra')}>{r.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
