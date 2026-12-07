import { Clock } from 'lucide-react';
import { ahoraEnColombia, DIAS_SEMANA, estadoHorario, textoTramo, tramosDelDia, type BusinessHour } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

/**
 * Componentes de servidor: el estado "abierto/cerrado" se calcula al renderizar con la hora de
 * Colombia. No se re-renderiza en el cliente, así que no hay diferencias de hidratación.
 */

/** Píldora "Abierto · cierra a las 8 p. m." / "Cerrado · abre mañana…". */
export function OpenBadge({ hours, className, compact = false }: { hours: BusinessHour[] | null | undefined; className?: string; compact?: boolean }) {
  const estado = estadoHorario(hours);
  if (!estado) return null;
  const tono = estado.abierto ? (estado.cierraPronto ? 'bg-miel-100 text-tierra-600 ring-miel-400/50' : 'bg-selva-50 text-selva-800 ring-selva-600/30') : 'bg-coral-100 text-coral-600 ring-coral-500/20';
  const punto = estado.abierto ? (estado.cierraPronto ? 'bg-miel-500' : 'bg-selva-600') : 'bg-coral-500';
  const texto = compact ? estado.texto.split(' · ')[0] : estado.texto;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', tono, className)}>
      <span className="relative flex h-2 w-2" aria-hidden>
        {estado.abierto && <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', punto)} />}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', punto)} />
      </span>
      {texto}
    </span>
  );
}

/** Tabla de la semana con el día de hoy resaltado. Si no hay horario estructurado, muestra el texto libre. */
export function HoursTable({ hours, fallback }: { hours: BusinessHour[] | null | undefined; fallback?: string | null }) {
  if (!hours || hours.length === 0) {
    return fallback ? (
      <p className="flex items-start gap-2 text-sm"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-naranja-600" aria-hidden />{fallback}</p>
    ) : (
      <p className="text-sm text-pizarra">El negocio aún no publica su horario. Confírmalo por teléfono o WhatsApp.</p>
    );
  }
  const hoy = ahoraEnColombia().dia;
  return (
    <div>
      <OpenBadge hours={hours} />
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">Horario de atención (hora de Colombia)</caption>
        <tbody>
          {DIAS_SEMANA.map((dia, i) => {
            const t = tramosDelDia(hours, i);
            return (
              <tr key={dia} className={cn('border-b border-selva-900/5 last:border-0', i === hoy && 'font-semibold text-selva-900')} aria-current={i === hoy ? 'date' : undefined}>
                <th scope="row" className={cn('py-1.5 pr-3 text-left', i === hoy ? 'font-semibold' : 'font-normal')}>
                  {dia}
                  {i === hoy && <span className="ml-1.5 rounded-full bg-naranja-100 px-1.5 py-px text-[10px] font-semibold text-naranja-800 uppercase">Hoy</span>}
                </th>
                <td className={cn('py-1.5 text-right', t.length === 0 && 'text-coral-600')}>{t.length ? t.map(textoTramo).join(', ') : 'Cerrado'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-pizarra">Hora de Colombia. En festivos el horario puede cambiar.</p>
    </div>
  );
}
