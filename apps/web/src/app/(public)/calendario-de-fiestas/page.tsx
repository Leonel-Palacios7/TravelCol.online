import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, Flag, PartyPopper } from 'lucide-react';
import { festivosColombia, todayInBogota } from '@travelcol/contracts';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/cn';
import { fechaFiesta, fechasDelAnio, MESES, NOMBRE_AMBITO } from '@/lib/historia';

export const metadata: Metadata = {
  title: 'Calendario de fiestas de Villeta, Sasaima y La Vega',
  description: 'Fiestas, aniversarios y fechas especiales de cada municipio y de Colombia, mes a mes, con los festivos del año.',
  alternates: { canonical: '/calendario-de-fiestas' },
};

type SP = Promise<{ municipio?: string; anio?: string }>;
const AMBITOS = ['todos', 'villeta', 'sasaima', 'la-vega', 'colombia'] as const;
const COLOR: Record<string, string> = {
  colombia: 'bg-anil-100 text-anil-700',
  villeta: 'bg-naranja-100 text-naranja-800',
  sasaima: 'bg-selva-100 text-selva-800',
  'la-vega': 'bg-miel-100 text-tinta',
};

export default async function CalendarioPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const hoy = todayInBogota();
  const anioActual = Number(hoy.slice(0, 4));
  const anio = [anioActual, anioActual + 1].includes(Number(sp.anio)) ? Number(sp.anio) : anioActual;
  const ambito = (AMBITOS as readonly string[]).includes(sp.municipio ?? '') ? sp.municipio! : 'todos';
  const fechas = fechasDelAnio(anio).filter((f) => ambito === 'todos' || f.ambito === ambito);
  const proxima = fechas.find((f) => f.fin >= hoy);
  const festivos = [...festivosColombia(anio)].sort();
  const enlace = (cambios: Record<string, string | number>) => {
    const p = new URLSearchParams();
    const base = { municipio: ambito === 'todos' ? '' : ambito, anio: anio === anioActual ? '' : String(anio), ...cambios };
    Object.entries(base).forEach(([k, v]) => v && v !== 'todos' && p.set(k, String(v)));
    const q = p.toString();
    return q ? `/calendario-de-fiestas?${q}` : '/calendario-de-fiestas';
  };

  return (
    <>
      <PageHeader eyebrow="Fechas para celebrar" title="Calendario de fiestas">
        Fiestas, aniversarios y fechas especiales de cada municipio y de Colombia. En cada una, el inicio y el mapa se visten de fiesta.
      </PageHeader>

      <section className="container-tc py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Filtrar por municipio" className="flex flex-wrap gap-2">
            {AMBITOS.map((a) => (
              <Link key={a} href={enlace({ municipio: a })} className={cn('chip', ambito === a && 'chip-activo')} aria-current={ambito === a ? 'true' : undefined}>
                {a === 'todos' ? 'Todos' : NOMBRE_AMBITO[a]}
              </Link>
            ))}
          </nav>
          <nav aria-label="Año" className="flex gap-2">
            {[anioActual, anioActual + 1].map((y) => (
              <Link key={y} href={enlace({ anio: y === anioActual ? '' : y })} className={cn('chip', anio === y && 'chip-activo')}>{y}</Link>
            ))}
          </nav>
        </div>

        {proxima && (
          <div className="mt-6 flex items-start gap-4 rounded-3xl bg-gradient-to-r from-naranja-100 via-miel-100 to-anil-100 p-6" data-testid="proxima-fiesta">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-naranja-600 shadow-sm"><PartyPopper className="h-6 w-6" aria-hidden /></span>
            <div>
              <p className="text-sm text-pizarra">{proxima.inicio <= hoy ? 'Hoy se celebra' : 'Próxima fecha especial'}</p>
              <p className="text-xl font-bold text-selva-900">{proxima.nombre}</p>
              <p className="text-sm text-pizarra">{NOMBRE_AMBITO[proxima.ambito]} · {fechaFiesta(proxima)}</p>
            </div>
          </div>
        )}

        <ol className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3" data-testid="calendario-fiestas">
          {MESES.map((mes, i) => {
            const delMes = fechas.filter((f) => f.mes === i + 1);
            if (!delMes.length) return null;
            return (
              <li key={mes} className="card p-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-selva-900 capitalize"><CalendarDays className="h-5 w-5 text-naranja-600" aria-hidden />{mes}</h2>
                <ul className="mt-3 space-y-3">
                  {delMes.map((f) => {
                    const esHoy = f.inicio <= hoy && hoy <= f.fin;
                    return (
                      <li key={f.ambito + f.nombre} className={cn('rounded-2xl p-3', esHoy ? 'bg-naranja-50 ring-2 ring-naranja-400' : 'bg-arena/60')}>
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-naranja-700">{f.aproximada ? 'Mes' : f.dias && f.dias > 1 ? `${f.dia}–${f.dia + f.dias - 1}` : f.dia}</span>
                          <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', COLOR[f.ambito])}>{NOMBRE_AMBITO[f.ambito]}</span>
                          {esHoy && <span className="rounded-full bg-naranja-500 px-2 py-0.5 text-xs font-bold text-tinta">Hoy</span>}
                        </p>
                        <p className="mt-1 font-semibold text-selva-900">{f.nombre}</p>
                        <p className="text-sm text-pizarra">{f.descripcion}</p>
                        {f.ambito !== 'colombia' && (
                          <Link href={`/destinos/${f.ambito}/historia`} className="mt-1 inline-block text-xs font-semibold text-naranja-700 hover:underline">Historia de {NOMBRE_AMBITO[f.ambito]}</Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>

        <section className="mt-12" aria-labelledby="festivos">
          <h2 id="festivos" className="flex items-center gap-2 text-2xl font-bold text-selva-900"><Flag className="h-6 w-6 text-naranja-600" aria-hidden />Festivos en Colombia {anio}</h2>
          <p className="mt-1 text-sm text-pizarra">Incluye los que se trasladan al lunes (Ley 51 de 1983) y los de Semana Santa. Ideales para planear el puente.</p>
          <ul className="mt-4 flex flex-wrap gap-2" data-testid="festivos">
            {festivos.map((d) => {
              const [, m, dd] = d.split('-');
              const fecha = new Date(`${d}T12:00:00Z`);
              const dia = new Intl.DateTimeFormat('es-CO', { weekday: 'short', timeZone: 'UTC' }).format(fecha);
              return <li key={d} className={cn('chip cursor-default hover:translate-y-0', d < hoy && 'text-pizarra line-through')}>{dia} {Number(dd)} {MESES[Number(m) - 1]?.slice(0, 3)}</li>;
            })}
          </ul>
        </section>

        <p className="mt-10 text-sm text-pizarra">
          Las fechas marcadas como aproximadas cambian cada año: la programación exacta se publica en <Link href="/eventos" className="font-semibold text-naranja-700 hover:underline">Eventos</Link> cuando la alcaldía la confirma. ¿Organizas una fiesta o un evento? <Link href="/cuenta/eventos/nuevo" className="font-semibold text-naranja-700 hover:underline">Publícalo</Link>.
        </p>
      </section>
    </>
  );
}
