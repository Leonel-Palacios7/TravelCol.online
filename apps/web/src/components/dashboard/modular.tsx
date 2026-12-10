import type { ReactNode } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, BedDouble, CheckCircle2, Circle, Lightbulb, MapPin, Mountain, Sparkles, Store } from 'lucide-react';
import { PestanasAsistente } from './PestanasAsistente';
import { apiGet } from '@/lib/api-server';
import { getIdioma, getTr } from '@/lib/i18n/server';
import { formatDate, formatTime } from '@/lib/format';
import type { DestinationRow } from '@/lib/types';
import { compactCOP, fullCOP } from './format';
import { cn } from '@/lib/cn';

/** Saludo según la hora de Colombia. */
export async function saludo() {
  const tr = await getTr();
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  if (h < 12) return tr('Buenos días', 'Good morning');
  if (h < 19) return tr('Buenas tardes', 'Good afternoon');
  return tr('Buenas noches', 'Good evening');
}

export interface Pendiente { n: number; texto: string; href: string }
export interface Sugerencia { texto: string; href: string; detalle?: string }

/**
 * Asistente del panel (columna derecha): resumen del día, el foco principal y tres pestañas: Tareas
 * (lo pendiente con su número), Ideas (siguientes pasos útiles para el rol) y Alertas (lo que vence o
 * tiene plazo). Todo sale de los datos reales del panel; no hay IA ni textos inventados.
 */
export async function Asistente({ pendientes, sinPendientes, ideas = [], alertas = [], extra }: {
  pendientes: Pendiente[]; sinPendientes?: string; ideas?: Sugerencia[]; alertas?: Sugerencia[]; extra?: ReactNode;
}) {
  const tr = await getTr();
  const activos = pendientes.filter((p) => p.n > 0).sort((a, b) => b.n - a.n);
  const total = activos.reduce((a, p) => a + p.n, 0);
  const foco = activos[0];
  const lista = (items: Sugerencia[], icono: ReactNode, vacio: string, tono: string) =>
    items.length === 0 ? <p className="rounded-lg bg-selva-50 px-3 py-2 text-sm text-selva-800">{vacio}</p> : (
      <ul className="space-y-1.5">
        {items.map((it) => (
          <li key={it.href + it.texto}>
            <Link href={it.href} className={cn('flex gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-selva-50', tono)}>
              {icono}
              <span className="flex-1"><span className="block font-medium">{it.texto}</span>{it.detalle && <span className="block text-xs text-pizarra">{it.detalle}</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  const tareas = (
    <ul className="space-y-1.5">
      {pendientes.map((p) => (
        <li key={p.href + p.texto}>
          <Link href={p.href} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-selva-50">
            {p.n > 0 ? <Circle className="h-4 w-4 shrink-0 text-naranja-600" aria-hidden /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-selva-600" aria-hidden />}
            <span className={cn('flex-1', p.n === 0 && 'text-pizarra')}>{p.texto}</span>
            <span className={cn('text-xs font-semibold tabular-nums', p.n > 0 ? 'text-naranja-700' : 'text-pizarra')}>{p.n}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="card flex h-full flex-col p-5" aria-labelledby="asistente-titulo" data-testid="asistente-panel">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><Sparkles className="h-4 w-4" aria-hidden /></span>
        <div>
          <h2 id="asistente-titulo" className="font-semibold text-selva-900">{tr('Asistente TravelCol', 'TravelCol assistant')}</h2>
          <p className="text-[11px] text-pizarra">{tr('Resumen y próximos pasos', 'Summary and next steps')}</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-crema p-3 text-sm text-tinta ring-1 ring-selva-900/5">
        <p className="text-[11px] font-semibold tracking-wide text-pizarra uppercase">{tr('Resumen del día', 'Daily summary')}</p>
        <p className="mt-1">
          {total === 0
            ? (sinPendientes ?? tr('Todo al día: no hay nada esperando tu revisión.', 'All caught up: nothing is waiting for you.'))
            : tr(`Tienes ${total} ${total === 1 ? 'asunto pendiente' : 'asuntos pendientes'} en ${activos.length} ${activos.length === 1 ? 'módulo' : 'módulos'}.`, `You have ${total} pending ${total === 1 ? 'item' : 'items'} across ${activos.length} ${activos.length === 1 ? 'module' : 'modules'}.`)}
        </p>
      </div>
      {foco && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold tracking-wide text-pizarra uppercase">{tr('Enfoque', 'Focus')}</p>
          <Link href={foco.href} className="mt-1 flex items-center justify-between rounded-xl bg-naranja-50 px-3 py-2 text-sm font-medium text-naranja-800 ring-1 ring-naranja-200 hover:bg-naranja-100">
            {foco.texto} <span className="rounded-full bg-white px-2 text-xs font-bold">{foco.n}</span>
          </Link>
        </div>
      )}
      <PestanasAsistente pestanas={[
        { clave: 'tareas', etiqueta: tr('Tareas', 'Tasks'), cuenta: total, contenido: tareas },
        { clave: 'ideas', etiqueta: tr('Ideas', 'Ideas'), cuenta: ideas.length, contenido: lista(ideas, <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-miel-600" aria-hidden />, tr('Sin ideas por ahora.', 'No ideas right now.'), 'text-tinta') },
        { clave: 'alertas', etiqueta: tr('Alertas', 'Alerts'), cuenta: alertas.length, alerta: true, contenido: lista(alertas, <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-600" aria-hidden />, tr('Sin alertas: nada vence ni está atrasado.', 'No alerts: nothing is due or overdue.'), 'text-tinta') },
      ]} />
      {extra && <div className="mt-auto pt-4">{extra}</div>}
    </section>
  );
}

type Vista = 'admin' | 'proveedor' | 'negocio' | 'viajero';
interface Mov { id: string; kind: 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA'; code: string; title: string; who: string; municipio: { slug: string; name: string }; at: string; estado: string; amountCop: number }

/**
 * Actividad reciente con pestañas por municipio: los últimos pagos del rol, filtrables por municipio
 * sin salir del resumen. "Ver todo" abre el módulo Pagos con el mismo filtro.
 */
export async function ActividadMunicipio({ vista, base, modulo, municipio }: { vista: Vista; base: string; modulo: string; municipio?: string }) {
  const tr = await getTr();
  const en = (await getIdioma()) === 'en';
  const params = new URLSearchParams({ vista, pageSize: '6', estado: 'TODOS' });
  if (municipio) params.set('municipio', municipio);
  const [data, destinos] = await Promise.all([
    apiGet<{ items: Mov[]; totalCop: number; total: number }>(`/dashboards/payments?${params}`).catch(() => null),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  const ICON = { EXPERIENCIA: Mountain, HOSPEDAJE: BedDouble, CUOTA: Store };
  const ESTADO: Record<string, [string, string]> = {
    APROBADO: [tr('Aprobado', 'Approved'), 'bg-selva-100 text-selva-800'], PENDIENTE: [tr('Pendiente', 'Pending'), 'bg-miel-100 text-[#7a5600]'],
    RECHAZADO: [tr('Rechazado', 'Declined'), 'bg-coral-100 text-coral-600'], ANULADO: [tr('Anulado', 'Voided'), 'bg-arena text-pizarra'],
  };
  const qs = (m?: string) => (m ? `?municipio=${m}` : '');
  return (
    <section className="card min-w-0 p-5" aria-labelledby="actividad-titulo" data-testid="actividad-municipio">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="actividad-titulo" className="font-semibold text-selva-900">{tr('Actividad reciente', 'Recent activity')}</h2>
          <p className="text-xs text-pizarra">{tr('Últimos pagos y su estado, por municipio', 'Latest payments and their status, by town')}</p>
        </div>
        <Link href={`${modulo}${qs(municipio)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline">
          {tr('Ver todo en Pagos', 'See all in Payments')}<ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={tr('Municipio', 'Town')}>
        <MapPin className="mt-1.5 h-3.5 w-3.5 text-naranja-600" aria-hidden />
        {[{ slug: '', name: tr('Todos', 'All') }, ...destinos].map((d) => (
          <Link key={d.slug || 'todos'} href={`${base}${qs(d.slug)}`} scroll={false} aria-current={(municipio ?? '') === d.slug ? 'true' : undefined}
            className={cn('rounded-full px-3 py-1 text-xs font-medium ring-1', (municipio ?? '') === d.slug ? 'bg-selva-900 text-white ring-selva-900' : 'bg-white text-selva-900 ring-selva-900/10 hover:ring-naranja-400')}>
            {d.name}
          </Link>
        ))}
      </div>
      {!data || data.items.length === 0 ? (
        <p className="py-8 text-center text-sm text-pizarra">{tr('Sin pagos para mostrar.', 'No payments to show.')}</p>
      ) : (
        <div className="-mx-2 mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="rounded-lg bg-crema text-[11px] tracking-wide text-pizarra uppercase">
                <th className="px-2 py-2 font-semibold">{tr('Actividad', 'Activity')}</th>
                <th className="hidden px-2 py-2 font-semibold 2xl:table-cell">{tr('Código', 'Code')}</th>
                <th className="px-2 py-2 font-semibold">{tr('Monto', 'Amount')}</th>
                <th className="px-2 py-2 font-semibold">{tr('Estado', 'Status')}</th>
                <th className="px-2 py-2 font-semibold">{tr('Fecha', 'Date')}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((m) => {
                const I = ICON[m.kind];
                const [et, ec] = ESTADO[m.estado] ?? [m.estado, 'bg-arena text-pizarra'];
                return (
                  <tr key={m.kind + m.id} className="border-t border-selva-900/5">
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-naranja-50 text-naranja-700"><I className="h-4 w-4" aria-hidden /></span>
                        <div className="min-w-0 max-w-[14rem]"><p className="truncate font-medium text-selva-900">{m.title}</p><p className="truncate text-[11px] text-pizarra">{m.municipio.name}{vista !== 'viajero' ? ` · ${m.who}` : ''}</p></div>
                      </div>
                    </td>
                    <td className="hidden px-2 py-2.5 font-mono text-xs text-pizarra 2xl:table-cell">{m.code}</td>
                    <td className="px-2 py-2.5 font-semibold tabular-nums">{fullCOP(m.amountCop)}</td>
                    <td className="px-2 py-2.5"><span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', ec)}>{et}</span></td>
                    <td className="px-2 py-2.5 text-xs whitespace-nowrap">{formatDate(m.at, en ? 'en' : 'es')}, {formatTime(m.at, en ? 'en' : 'es')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 px-2 text-[11px] text-pizarra">{tr(`${data.total} movimientos · ${compactCOP(data.totalCop)} en total`, `${data.total} transactions · ${compactCOP(data.totalCop)} in total`)}</p>
        </div>
      )}
    </section>
  );
}
