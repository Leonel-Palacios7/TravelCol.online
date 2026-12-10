import Link from 'next/link';
import { BedDouble, CreditCard, Download, Filter, MapPin, Mountain, Search, Store } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { getIdioma, getTr } from '@/lib/i18n/server';
import { formatDate, formatTime } from '@/lib/format';
import type { DestinationRow } from '@/lib/types';
import { Avatar } from '@/components/dashboard/ui';
import { compactCOP, fullCOP, thousands } from '@/components/dashboard/format';
import { cn } from '@/lib/cn';

type Vista = 'admin' | 'proveedor' | 'negocio' | 'viajero';
type Kind = 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA';
type Estado = 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' | 'ANULADO';
interface Row { id: string; kind: Kind; code: string; title: string; who: string; municipio: { slug: string; name: string }; at: string; estado: Estado; amountCop: number; method: string | null }
interface Ledger {
  items: Row[]; total: number; page: number; pageSize: number; totalCop: number; truncado: boolean;
  porTipo: Record<Kind, { count: number; cop: number }>;
  porMunicipio: Array<{ slug: string; name: string; count: number; cop: number }>;
}

const FILTROS = ['municipio', 'tipo', 'estado', 'desde', 'hasta', 'q', 'page'] as const;
const ESTADO_CLS: Record<Estado, string> = {
  APROBADO: 'bg-selva-100 text-selva-800', PENDIENTE: 'bg-miel-100 text-[#7a5600]', RECHAZADO: 'bg-coral-100 text-coral-600', ANULADO: 'bg-arena text-pizarra',
};

/**
 * Módulo "Pagos": un solo listado con todos los cobros que le tocan al rol (experiencias, hospedaje
 * y planes), filtros por municipio, tipo, estado y fechas, totales por tipo y por municipio.
 */
export async function ModuloPagos({ vista, base, sp, tipos }: { vista: Vista; base: string; sp: Record<string, string | string[] | undefined>; tipos: Kind[] }) {
  const tr = await getTr();
  const en = (await getIdioma()) === 'en';
  const val = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const params = new URLSearchParams({ vista });
  for (const k of FILTROS) if (val(k)) params.set(k, val(k));
  const [data, destinos] = await Promise.all([
    apiGet<Ledger>(`/dashboards/payments?${params}`).catch(() => null),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  const KIND: Record<Kind, { label: string; icon: typeof Mountain; cls: string }> = {
    EXPERIENCIA: { label: tr('Experiencias', 'Experiences'), icon: Mountain, cls: 'bg-naranja-50 text-naranja-800' },
    HOSPEDAJE: { label: tr('Hospedaje', 'Lodging'), icon: BedDouble, cls: 'bg-selva-100 text-selva-800' },
    CUOTA: { label: tr('Planes de negocios', 'Business plans'), icon: Store, cls: 'bg-anil-100 text-anil-700' },
  };
  const ESTADO: Record<Estado | 'TODOS', string> = {
    APROBADO: tr('Aprobados', 'Approved'), PENDIENTE: tr('Pendientes', 'Pending'), RECHAZADO: tr('Rechazados', 'Declined'), ANULADO: tr('Anulados', 'Voided'), TODOS: tr('Todos', 'All'),
  };
  const ESTADO_FILA: Record<Estado, string> = {
    APROBADO: tr('Aprobado', 'Approved'), PENDIENTE: tr('Pendiente', 'Pending'), RECHAZADO: tr('Rechazado', 'Declined'), ANULADO: tr('Anulado', 'Voided'),
  };
  const MEDIO: Record<string, string> = {
    CARD: tr('Tarjeta', 'Card'), PSE: 'PSE', NEQUI: 'Nequi', DAVIPLATA: 'Daviplata', BANCOLOMBIA_TRANSFER: tr('Transferencia Bancolombia', 'Bancolombia transfer'),
    BANCOLOMBIA_QR: 'QR Bancolombia', PAYPAL: 'PayPal', CASH: tr('Efectivo', 'Cash'), EFECTIVO: tr('Efectivo', 'Cash'),
  };
  const enlace = (cambios: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const k of FILTROS) if (val(k) && k !== 'page') p.set(k, val(k));
    for (const [k, v] of Object.entries(cambios)) { if (v) p.set(k, v); else p.delete(k); }
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const municipio = val('municipio');
  const paginas = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-5" data-testid="modulo-pagos">
      {/* Municipios como pestañas: la forma más rápida de filtrar. */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tr('Municipio', 'Town')}>
        <MapPin className="h-4 w-4 text-naranja-600" aria-hidden />
        {[{ slug: '', name: tr('Todos los municipios', 'All towns') }, ...destinos].map((d) => (
          <Link key={d.slug || 'todos'} href={enlace({ municipio: d.slug || null })} aria-current={municipio === d.slug ? 'true' : undefined}
            className={cn('rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition', municipio === d.slug ? 'bg-selva-900 text-white ring-selva-900' : 'bg-white text-selva-900 ring-selva-900/10 hover:ring-naranja-400')}>
            {d.name}
          </Link>
        ))}
      </div>

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative overflow-hidden rounded-xl2 bg-gradient-to-br from-selva-800 via-selva-900 to-selva-950 p-5 text-white shadow-tarjeta">
            <p className="text-xs text-white/70">{tr('Total del filtro', 'Filtered total')}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{fullCOP(data.totalCop)}</p>
            <p className="text-xs text-white/70">{thousands(data.total)} {tr('movimientos', 'transactions')}{municipio ? ` · ${destinos.find((d) => d.slug === municipio)?.name ?? ''}` : ''}</p>
          </div>
          {tipos.map((k) => {
            const I = KIND[k].icon;
            const t = data.porTipo[k];
            return (
              <Link key={k} href={enlace({ tipo: val('tipo') === k ? null : k })} aria-pressed={val('tipo') === k}
                className={cn('card p-5 transition hover:shadow-suave', val('tipo') === k && 'ring-2 ring-naranja-500')}>
                <p className="flex items-center justify-between text-xs font-semibold text-pizarra">{KIND[k].label}<span className={cn('grid h-8 w-8 place-items-center rounded-xl', KIND[k].cls)}><I className="h-4 w-4" aria-hidden /></span></p>
                <p className="mt-1 text-2xl font-bold text-selva-900 tabular-nums">{compactCOP(t.cop)}</p>
                <p className="text-xs text-pizarra">{thousands(t.count)} {tr('movimientos', 'transactions')}</p>
              </Link>
            );
          })}
        </div>
      )}

      <form method="get" action={base} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))_auto]" aria-label={tr('Filtros de pagos', 'Payment filters')}>
        {municipio && <input type="hidden" name="municipio" value={municipio} />}
        <label className="relative">
          <span className="sr-only">{tr('Buscar', 'Search')}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-pizarra" aria-hidden />
          <input name="q" defaultValue={val('q')} placeholder={tr('Código, experiencia, hotel o negocio', 'Code, experience, hotel or business')} className="input pl-9" />
        </label>
        <select name="tipo" defaultValue={val('tipo')} className="input" aria-label={tr('Tipo', 'Type')}>
          <option value="">{tr('Todos los tipos', 'All types')}</option>
          {tipos.map((k) => <option key={k} value={k}>{KIND[k].label}</option>)}
        </select>
        <select name="estado" defaultValue={val('estado') || 'APROBADO'} className="input" aria-label={tr('Estado', 'Status')}>
          {(['APROBADO', 'PENDIENTE', 'RECHAZADO', 'ANULADO', 'TODOS'] as const).map((e) => <option key={e} value={e}>{ESTADO[e]}</option>)}
        </select>
        <input type="date" name="desde" defaultValue={val('desde')} className="input" aria-label={tr('Desde', 'From')} />
        <input type="date" name="hasta" defaultValue={val('hasta')} className="input" aria-label={tr('Hasta', 'To')} />
        <button className="btn-primary"><Filter className="h-4 w-4" aria-hidden />{tr('Filtrar', 'Filter')}</button>
      </form>

      {!data ? (
        <p className="card p-6 text-center text-sm text-pizarra">{tr('No pudimos cargar los pagos. Intenta de nuevo.', 'We could not load payments. Try again.')}</p>
      ) : (
        <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_300px]">
          <section className="card min-w-0 p-4 sm:p-5" aria-labelledby="mov-titulo">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="mov-titulo" className="font-semibold text-selva-900">{tr('Movimientos', 'Transactions')}</h2>
              <span className="text-xs text-pizarra">{tr(`Página ${data.page} de ${paginas}`, `Page ${data.page} of ${paginas}`)}</span>
            </div>
            {data.items.length === 0 ? (
              <p className="py-10 text-center text-sm text-pizarra">{tr('No hay pagos con estos filtros.', 'No payments match these filters.')}</p>
            ) : (
              <div className="-mx-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="text-[11px] tracking-wide text-pizarra uppercase">
                      <th className="px-2 pb-2 font-semibold">{tr('Movimiento', 'Transaction')}</th>
                      <th className="px-2 pb-2 font-semibold">{tr('Código', 'Code')}</th>
                      <th className="px-2 pb-2 font-semibold">{tr('Municipio', 'Town')}</th>
                      <th className="px-2 pb-2 font-semibold">{tr('Fecha', 'Date')}</th>
                      <th className="px-2 pb-2 font-semibold">{tr('Estado', 'Status')}</th>
                      <th className="px-2 pb-2 text-right font-semibold">{tr('Monto', 'Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((r) => {
                      const I = KIND[r.kind].icon;
                      return (
                        <tr key={`${r.kind}${r.id}`} className="border-t border-selva-900/5">
                          <td className="px-2 py-2.5">
                            <div className="flex items-center gap-3">
                              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full', KIND[r.kind].cls)}><I className="h-4 w-4" aria-hidden /></span>
                              <div className="min-w-0 max-w-[16rem]">
                                <p className="truncate font-medium text-selva-900">{r.title}</p>
                                <p className="flex items-center gap-1 truncate text-xs text-pizarra">{vista !== 'viajero' && <Avatar name={r.who} className="h-4 w-4 text-[8px] ring-0" />}{vista === 'viajero' ? KIND[r.kind].label : r.who}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-2.5 font-mono text-xs text-pizarra">{r.code}</td>
                          <td className="px-2 py-2.5 text-xs">{r.municipio.name}</td>
                          <td className="px-2 py-2.5 text-xs whitespace-nowrap">{formatDate(r.at, en ? 'en' : 'es')}<span className="block text-[11px] text-pizarra">{formatTime(r.at, en ? 'en' : 'es')}</span></td>
                          <td className="px-2 py-2.5"><span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', ESTADO_CLS[r.estado])}>{ESTADO_FILA[r.estado]}</span></td>
                          <td className="px-2 py-2.5 text-right font-semibold tabular-nums">{fullCOP(r.amountCop)}<span className="block text-[11px] font-normal text-pizarra">{r.method ? (MEDIO[r.method] ?? r.method.replace(/_/g, ' ').toLowerCase()) : '—'}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {paginas > 1 && (
              <nav className="mt-4 flex justify-between text-sm" aria-label={tr('Páginas', 'Pages')}>
                {data.page > 1 ? <Link className="btn-ghost" href={enlace({ page: String(data.page - 1) })}>{tr('Anterior', 'Previous')}</Link> : <span />}
                {data.page < paginas ? <Link className="btn-ghost" href={enlace({ page: String(data.page + 1) })}>{tr('Siguiente', 'Next')}</Link> : <span />}
              </nav>
            )}
            {data.truncado && <p className="mt-3 text-xs text-pizarra">{tr('Se muestran los movimientos más recientes; usa las fechas para ver periodos anteriores.', 'Showing the most recent transactions; use the dates to see earlier periods.')}</p>}
          </section>

          <aside className="card h-fit p-5" aria-labelledby="mun-titulo">
            <h2 id="mun-titulo" className="flex items-center gap-2 font-semibold text-selva-900"><CreditCard className="h-4 w-4 text-naranja-600" aria-hidden />{tr('Por municipio', 'By town')}</h2>
            <ul className="mt-4 space-y-3">
              {data.porMunicipio.length === 0 && <li className="text-sm text-pizarra">{tr('Sin movimientos.', 'No transactions.')}</li>}
              {data.porMunicipio.map((m) => {
                const pct = data.totalCop ? Math.round((m.cop / data.totalCop) * 100) : 0;
                return (
                  <li key={m.slug}>
                    <Link href={enlace({ municipio: municipio === m.slug ? null : m.slug })} className="block rounded-lg p-1 hover:bg-crema">
                      <p className="flex justify-between text-sm"><span className="font-medium text-selva-900">{m.name}</span><span className="tabular-nums">{compactCOP(m.cop)}</span></p>
                      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-arena"><span className="block h-full rounded-full bg-naranja-400" style={{ width: `${pct}%` }} /></span>
                      <p className="mt-0.5 text-[11px] text-pizarra">{m.count} {tr('movimientos', 'transactions')} · {pct} %</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 flex items-start gap-1.5 text-[11px] text-pizarra"><Download className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />{tr('Valores en pesos colombianos. Los pagos con PayPal se muestran con el valor de la reserva en COP.', 'Amounts in Colombian pesos. PayPal payments show the booking value in COP.')}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
