import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Clock3, Download, MapPin, RotateCcw, Search, SlidersHorizontal, Wallet } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { formatDate, formatTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { getIdioma, getT } from '@/lib/i18n/server';
import { fullCOP, thousands } from './format';
import { Avatar } from './ui';
import { Contador } from '@/components/efectos/Contador';

type Kind = 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA' | 'REEMBOLSO';
type State = 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' | 'ANULADO';
interface Movement { id: string; kind: Kind; code: string; title: string; who: string; at: string; state: State; amountCop: number; method: string | null; destination: { slug: string; name: string } | null }
interface Data {
  totals: { aprobadoCop: number; pendienteCop: number; reembolsadoCop: number; count: number; truncated: boolean };
  porMunicipio: Array<{ slug: string; name: string; aprobadoCop: number; count: number }>;
  porTipo: Array<{ kind: Kind; aprobadoCop: number; count: number }>;
  destinations: Array<{ slug: string; name: string }>;
  items: Movement[];
  page: number; pages: number; total: number;
}
export interface PagosFiltros { tipo?: string; municipio?: string; estado?: string; desde?: string; hasta?: string; q?: string; vista?: string; page?: string }

const KIND: Record<Kind, { label: string; cls: string; bar: string }> = {
  EXPERIENCIA: { label: 'Experiencias', cls: 'bg-naranja-50 text-naranja-800', bar: 'bg-naranja-500' },
  HOSPEDAJE: { label: 'Hospedaje', cls: 'bg-selva-100 text-selva-800', bar: 'bg-selva-600' },
  CUOTA: { label: 'Cuotas de plan', cls: 'bg-anil-100 text-anil-700', bar: 'bg-anil-600' },
  REEMBOLSO: { label: 'Reembolsos', cls: 'bg-coral-100 text-coral-600', bar: 'bg-coral-600' },
};
const STATE: Record<State, { label: string; cls: string }> = {
  APROBADO: { label: 'Aprobado', cls: 'bg-selva-100 text-selva-800' },
  PENDIENTE: { label: 'Pendiente', cls: 'bg-miel-100 text-[#7a5600]' },
  RECHAZADO: { label: 'Rechazado', cls: 'bg-coral-100 text-coral-600' },
  ANULADO: { label: 'Anulado', cls: 'bg-pizarra/10 text-pizarra' },
};
const METHOD: Record<string, string> = { CARD: 'Tarjeta', NEQUI: 'Nequi', PSE: 'PSE', DAVIPLATA: 'Daviplata', BANCOLOMBIA_TRANSFER: 'Bancolombia', TRANSFERENCIA: 'Transferencia', WOMPI: 'Wompi', EFECTIVO: 'Efectivo' };

/**
 * Módulo «Pagos»: une en un solo lugar todo el dinero (experiencias, hospedaje, cuotas de plan y
 * reembolsos), con filtros por tipo, municipio, estado, fechas y texto. Cada rol ve solo lo suyo.
 */
export async function PagosModulo({ basePath, sp, titulo, descripcion, tipos, vistas }: {
  basePath: string;
  sp: PagosFiltros;
  titulo: string;
  descripcion: string;
  /** Tipos de movimiento que aplican a este rol. */
  tipos: Kind[];
  /** Pestañas «Lo que pagué / Lo que vendí» cuando la persona compra y también vende. */
  vistas?: Array<{ value?: string; label: string }>;
}) {
  const t = await getT();
  const idioma = await getIdioma();
  const params = new URLSearchParams();
  for (const k of ['tipo', 'municipio', 'estado', 'desde', 'hasta', 'q', 'vista', 'page'] as const) if (sp[k]) params.set(k, sp[k]!);
  const d = await apiGet<Data>(`/dashboards/movements?${params.toString()}`);

  const link = (cambio: Partial<PagosFiltros>) => {
    const q = new URLSearchParams();
    const next = { ...sp, page: undefined, ...cambio };
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const maxMun = Math.max(1, ...d.porMunicipio.map((m) => m.aprobadoCop));
  const totalTipos = d.porTipo.reduce((s, x) => s + Math.max(0, x.aprobadoCop), 0) || 1;
  const filtrado = !!(sp.tipo || sp.municipio || sp.estado || sp.desde || sp.hasta || sp.q);

  return (
    <div>
      {/* Encabezado: título y vistas */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-selva-900 sm:text-3xl">{t(titulo)}</h1>
          <p className="mt-1 max-w-2xl text-sm text-pizarra">{t(descripcion)}</p>
        </div>
        {vistas && (
          <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-selva-900/10" role="tablist">
            {vistas.map((v) => (
              <Link key={v.label} href={link({ vista: v.value, tipo: undefined })} role="tab" aria-selected={sp.vista === v.value}
                className={cn('rounded-full px-4 py-1.5 text-sm font-semibold', sp.vista === v.value ? 'bg-selva-900 text-white' : 'text-selva-900 hover:bg-selva-50')}>
                {t(v.label)}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Saldo (estilo billetera) + reparto por tipo + municipios */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="fondo-cuadricula relative overflow-hidden rounded-xl2 bg-selva-950 p-6 text-white shadow-tarjeta lg:col-span-5" aria-label={t('Resumen de pagos')}>
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-naranja-500/25 blur-2xl" aria-hidden />
          <div className="relative flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm text-white/80"><Wallet className="h-4 w-4 text-miel-300" aria-hidden />{t('Total aprobado')}</p>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold">{filtrado ? t('Con filtros') : t('Todo el historial')}</span>
          </div>
          <p className="relative mt-2 text-4xl font-bold tracking-tight tabular-nums"><Contador valor={d.totals.aprobadoCop} prefijo="$" /></p>
          <p className="relative mt-1 text-xs text-white/70">{t('{n} movimientos', { n: thousands(d.totals.count) })}</p>
          <div className="relative mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-white/75"><Clock3 className="h-3.5 w-3.5" aria-hidden />{t('Pendiente')}</p>
              <p className="mt-0.5 font-bold tabular-nums">{fullCOP(d.totals.pendienteCop)}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-white/75"><RotateCcw className="h-3.5 w-3.5" aria-hidden />{t('Reembolsado')}</p>
              <p className="mt-0.5 font-bold tabular-nums">{fullCOP(d.totals.reembolsadoCop)}</p>
            </div>
          </div>
          {d.porTipo.length > 0 && (
            <div className="relative mt-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                {d.porTipo.filter((x) => x.aprobadoCop > 0).map((x) => <span key={x.kind} className={KIND[x.kind].bar} style={{ width: `${(x.aprobadoCop / totalTipos) * 100}%` }} />)}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/85">
                {d.porTipo.map((x) => (
                  <li key={x.kind} className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', KIND[x.kind].bar)} aria-hidden />{t(KIND[x.kind].label)} · {x.count}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="card p-5 lg:col-span-7" aria-labelledby="pagos-mun">
          <div className="flex items-center justify-between gap-2">
            <h2 id="pagos-mun" className="flex items-center gap-2 font-semibold text-selva-900"><MapPin className="h-4 w-4 text-naranja-600" aria-hidden />{t('Por municipio')}</h2>
            {sp.municipio && <Link href={link({ municipio: undefined })} className="text-xs font-semibold text-naranja-700 underline">{t('Ver todos')}</Link>}
          </div>
          {d.porMunicipio.length ? (
            <ul className="mt-4 space-y-3">
              {d.porMunicipio.map((m) => (
                <li key={m.slug}>
                  <Link href={link({ municipio: m.slug })} className={cn('group block rounded-xl px-2 py-1.5 hover:bg-arena', sp.municipio === m.slug && 'bg-naranja-50 ring-1 ring-naranja-200')} aria-current={sp.municipio === m.slug ? 'true' : undefined}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-selva-900">{m.name}</span>
                      <span className="font-bold tabular-nums text-selva-900">{fullCOP(m.aprobadoCop)} <span className="text-xs font-normal text-pizarra">· {m.count}</span></span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-selva-900/5"><div className="h-full rounded-full bg-gradient-to-r from-naranja-500 to-selva-600" style={{ width: `${Math.max(4, (m.aprobadoCop / maxMun) * 100)}%` }} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-center text-sm text-pizarra">{t('Sin pagos aprobados con estos filtros.')}</p>
          )}
        </section>
      </div>

      {/* Filtros + actividad */}
      <section className="card mt-5 p-4 sm:p-5" aria-labelledby="pagos-act">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="pagos-act" className="font-semibold text-selva-900">{t('Movimientos')}</h2>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t('Tipo de movimiento')}>
            {[undefined, ...tipos].map((k) => (
              <Link key={k ?? 'todos'} href={link({ tipo: k })} role="tab" aria-selected={sp.tipo === k}
                className={cn('chip', sp.tipo === k && 'chip-activo')}>
                {k ? t(KIND[k].label) : t('Todos')}
              </Link>
            ))}
          </div>
        </div>

        <form method="get" action={basePath} className="mt-4 grid gap-2 rounded-xl bg-arena p-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          {sp.vista && <input type="hidden" name="vista" value={sp.vista} />}
          {sp.tipo && <input type="hidden" name="tipo" value={sp.tipo} />}
          <label className="relative">
            <span className="sr-only">{t('Buscar')}</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pizarra" aria-hidden />
            <input name="q" defaultValue={sp.q} className="input pl-9" placeholder={t('Código, experiencia, negocio…')} />
          </label>
          <label>
            <span className="sr-only">{t('Municipio')}</span>
            <select name="municipio" defaultValue={sp.municipio ?? ''} className="input">
              <option value="">{t('Todos los municipios')}</option>
              {d.destinations.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">{t('Estado')}</span>
            <select name="estado" defaultValue={sp.estado ?? ''} className="input">
              <option value="">{t('Todos los estados')}</option>
              {(Object.keys(STATE) as State[]).map((s) => <option key={s} value={s}>{t(STATE[s].label)}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-3">
          <label className="flex items-center gap-1.5 text-xs text-pizarra">{t('Desde')}<input type="date" name="desde" defaultValue={sp.desde} className="input py-2" /></label>
          <label className="flex items-center gap-1.5 text-xs text-pizarra">{t('Hasta')}<input type="date" name="hasta" defaultValue={sp.hasta} className="input py-2" /></label>
          <div className="ml-auto flex gap-2">
            <button type="submit" className="btn-primary px-4 py-2"><SlidersHorizontal className="h-4 w-4" aria-hidden />{t('Filtrar')}</button>
            {filtrado && <Link href={link({ tipo: undefined, municipio: undefined, estado: undefined, desde: undefined, hasta: undefined, q: undefined })} className="btn-ghost px-4 py-2">{t('Limpiar')}</Link>}
          </div>
          </div>
        </form>

        {d.items.length ? (
          <div className="-mx-2 mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="text-[11px] tracking-wide text-pizarra uppercase">
                  <th className="px-2 py-2 font-semibold">{t('Movimiento')}</th>
                  <th className="px-2 py-2 font-semibold">{t('Municipio')}</th>
                  <th className="px-2 py-2 font-semibold">{t('Fecha')}</th>
                  <th className="px-2 py-2 font-semibold">{t('Estado')}</th>
                  <th className="px-2 py-2 text-right font-semibold">{t('Monto')}</th>
                </tr>
              </thead>
              <tbody>
                {d.items.map((m) => (
                  <tr key={`${m.kind}${m.id}`} className="border-t border-selva-900/5">
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.who} />
                        <div className="max-w-[18rem] min-w-0">
                          <p className="truncate font-semibold text-selva-900">{m.who}</p>
                          <p className="flex items-center gap-1.5 truncate text-xs text-pizarra">
                            <span className={cn('rounded px-1.5 py-px text-[10px] font-semibold', KIND[m.kind].cls)}>{t(KIND[m.kind].label)}</span>
                            <span className="truncate">{t(m.title)}</span>
                            <span className="font-mono text-[10px]">{m.code}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-pizarra">{m.destination?.name ?? '—'}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-pizarra">{formatDate(m.at, idioma)}<span className="block text-[11px]">{formatTime(m.at, idioma)}</span></td>
                    <td className="px-2 py-2.5"><span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', STATE[m.state].cls)}>{t(STATE[m.state].label)}</span></td>
                    <td className="px-2 py-2.5 text-right">
                      <p className={cn('flex items-center justify-end gap-1 font-bold whitespace-nowrap tabular-nums', m.amountCop < 0 ? 'text-coral-600' : 'text-selva-900')}>
                        {m.amountCop < 0 ? <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden /> : <ArrowUpRight className="h-3.5 w-3.5 text-selva-600" aria-hidden />}
                        {m.amountCop < 0 ? `−${fullCOP(-m.amountCop)}` : fullCOP(m.amountCop)}
                      </p>
                      {m.method && <p className="text-[11px] text-pizarra">{t(METHOD[m.method] ?? m.method)}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-pizarra">{filtrado ? t('No hay movimientos con estos filtros.') : t('Aún no hay pagos registrados.')}</p>
        )}

        {d.pages > 1 && (
          <nav aria-label={t('Paginación')} className="mt-4 flex items-center justify-between text-sm">
            <span className="text-pizarra">{t('Página {page} de {pages} · {total} registros', { page: d.page, pages: d.pages, total: d.total })}</span>
            <div className="flex gap-2">
              {d.page > 1 && <Link className="btn-ghost px-4 py-1.5" href={`${link({})}${link({}).includes('?') ? '&' : '?'}page=${d.page - 1}`}>{t('Anterior')}</Link>}
              {d.page < d.pages && <Link className="btn-ghost px-4 py-1.5" href={`${link({})}${link({}).includes('?') ? '&' : '?'}page=${d.page + 1}`}>{t('Siguiente')}</Link>}
            </div>
          </nav>
        )}
        {d.totals.truncated && <p className="mt-3 flex items-center gap-1.5 text-xs text-pizarra"><Download className="h-3.5 w-3.5" aria-hidden />{t('Se muestran los movimientos más recientes. Usa las fechas para ver periodos anteriores.')}</p>}
      </section>
    </div>
  );
}
