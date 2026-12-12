import type { ReactNode } from 'react';
import Link from 'next/link';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { par, type Par } from '@/lib/i18n/idioma';
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronRight, Star, type LucideIcon } from 'lucide-react';
import { LABELS, LABELS_EN } from '@travelcol/contracts';
import type { MoneyRow } from '@/lib/dashboard-types';
import { formatDate, formatTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { compactCOP, deltaText, fullCOP, initials } from './format';
import { saludo } from './modular';

/**
 * Encabezado de bienvenida: saludo según la hora, rol, una frase de contexto, hasta dos cifras clave
 * con su variación y la acción principal (estructura inspirada en paneles financieros, con la marca).
 */
export async function DashHeader({ name, role, period, actions, children, figures }: { name: string; role: string; period?: string; actions?: ReactNode; children?: ReactNode; figures?: Array<{ label: string; value: string; delta?: number | null }> }) {
  const tr = await getTr();
  const hola = await saludo();
  period ??= tr("Últimos 30 días", "Last 30 days");
  const today = formatDate(new Date().toISOString(), await getIdioma());
  return (
    <header className="mb-6 rounded-xl2 bg-gradient-to-br from-white via-crema to-naranja-50 p-5 shadow-tarjeta ring-1 ring-selva-900/5 sm:p-7" data-testid="dash-header">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-[0.14em] text-naranja-700 uppercase">
            {role}<span className="h-1 w-1 rounded-full bg-naranja-400" aria-hidden /><span className="inline-flex items-center gap-1 font-medium normal-case tracking-normal text-pizarra"><CalendarDays className="h-3.5 w-3.5" aria-hidden />{period} · {today}</span>
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-selva-900 sm:text-3xl lg:text-4xl">{hola}, {name.replace(/\(.*?\)/g, '').trim().split(' ')[0]}</h1>
          {children && <div className="mt-1.5 max-w-2xl text-sm text-pizarra">{children}</div>}
        </div>
        <div className="flex flex-wrap items-end gap-6">
          {figures?.map((f) => (
            <div key={f.label}>
              <p className="text-xs text-pizarra">{f.label}</p>
              <p className="flex items-center gap-2 text-2xl font-bold tracking-tight text-selva-900 tabular-nums sm:text-3xl">
                {f.value}{f.delta !== undefined && <DeltaPill value={f.delta} />}
              </p>
            </div>
          ))}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
    </header>
  );
}

export async function DeltaPill({ value, invert, tone = 'light' }: { value: number | null; invert?: boolean; tone?: 'light' | 'dark' }) {
  const tr = await getTr();
  const good = value === null ? true : invert ? value <= 0 : value >= 0;
  const Icon = value !== null && value < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
        tone === 'dark' ? (good ? 'bg-white/15 text-selva-100' : 'bg-white/15 text-coral-100') : good ? 'bg-selva-100 text-selva-800' : 'bg-coral-100 text-coral-600',
      )}
      title={tr("Frente a los 30 días anteriores", "Compared with the previous 30 days")}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {deltaText(value)}
      <span className="sr-only"> {tr("frente a los 30 días anteriores", "compared with the previous 30 days")}</span>
    </span>
  );
}

/** Tarjeta de indicador. */
export function Kpi({ label, value, delta, hint, icon: Icon, href, invert }: { label: string; value: ReactNode; delta?: number | null; hint?: ReactNode; icon?: LucideIcon; href?: string; invert?: boolean }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-pizarra">{label}</p>
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-naranja-50 text-naranja-700">
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-2">
        <p className="text-2xl font-bold tracking-tight text-selva-900 tabular-nums">{value}</p>
        {delta !== undefined && <DeltaPill value={delta} invert={invert} />}
      </div>
      {hint && <p className="mt-1 text-xs text-pizarra">{hint}</p>}
    </>
  );
  const cls = 'card block p-5 transition-shadow';
  return href ? <Link href={href} className={cn(cls, 'hover:shadow-suave')}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Tarjeta protagonista (verde selva) con la cifra principal del rol. */
export function HeroCard({ label, value, delta, hint, children, footer }: { label: string; value: ReactNode; delta?: number | null; hint?: ReactNode; children?: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-xl2 bg-gradient-to-br from-selva-800 via-selva-900 to-selva-950 p-6 text-white shadow-tarjeta">
      <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-naranja-500/25 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-miel-400/15 blur-2xl" aria-hidden />
      <div className="relative">
        <p className="text-sm font-medium text-white/75">{label}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{value}</p>
          {delta !== undefined && <DeltaPill value={delta} tone="dark" />}
        </div>
        {hint && <p className="mt-1 text-xs text-white/70">{hint}</p>}
        {children && <div className="mt-4">{children}</div>}
        {footer && <div className="mt-4 border-t border-white/10 pt-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, action, children, className }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('card min-w-0 p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h2 className="text-base font-semibold text-selva-900">{title}</h2>}
            {subtitle && <p className="text-xs text-pizarra">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-0.5 text-xs font-semibold text-naranja-700 hover:underline">
      {children}
      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
    </Link>
  );
}

const DOT: Record<string, string> = {
  APPROVED: 'bg-selva-600', PAID: 'bg-selva-600', CONFIRMED: 'bg-selva-600', COMPLETED: 'bg-selva-600', CLOSED: 'bg-selva-600', ACTIVE: 'bg-selva-600', RESOLVED: 'bg-selva-600',
  PENDING: 'bg-miel-500', PENDING_PAYMENT: 'bg-miel-500', OPEN: 'bg-miel-500', IN_PROGRESS: 'bg-anil-500', PENDING_REVIEW: 'bg-miel-500', DRAFT: 'bg-pizarra/40',
  DECLINED: 'bg-coral-500', CANCELLED: 'bg-coral-500', EXPIRED: 'bg-pizarra/50', OVERDUE: 'bg-coral-500', SUSPENDED: 'bg-coral-500', REJECTED: 'bg-coral-500', ERROR: 'bg-coral-500', VOID: 'bg-pizarra/40',
};
const STATUS_TEXT: Record<string, string> = {
  ...LABELS.paymentStatus, ...LABELS.bookingStatus, ...LABELS.businessStatus,
  PAID: 'Pagada', OVERDUE: 'Vencida', VOID: 'Anulada', PENDING: 'Pendiente', OPEN: 'Abierta', IN_PROGRESS: 'En gestión', CLOSED: 'Cerrada', RESOLVED: 'Resuelto', DRAFT: 'Borrador',
};

/** Estado con punto de color + texto (nunca solo color). */
const STATUS_TEXT_EN: Record<string, string> = {
  ...LABELS_EN.paymentStatus, ...LABELS_EN.bookingStatus, ...LABELS_EN.businessStatus,
  PAID: 'Paid', OVERDUE: 'Overdue', VOID: 'Voided', PENDING: 'Pending', OPEN: 'Open', IN_PROGRESS: 'In progress', CLOSED: 'Closed', RESOLVED: 'Resolved', DRAFT: 'Draft',
};

export async function StatusDot({ status, label }: { status: string; label?: string }) {
  const textos = (await getIdioma()) === 'en' ? STATUS_TEXT_EN : STATUS_TEXT;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-selva-900">
      <span className={cn('h-2 w-2 rounded-full', DOT[status] ?? 'bg-pizarra/40')} aria-hidden />
      {label ?? textos[status] ?? status}
    </span>
  );
}

const KIND: Record<MoneyRow['kind'], { label: Par; cls: string }> = {
  EXPERIENCIA: { label: par("Experiencia", "Experience"), cls: 'bg-naranja-50 text-naranja-800' },
  HOSPEDAJE: { label: par("Hospedaje", "Lodging"), cls: 'bg-selva-100 text-selva-800' },
  CUOTA: { label: par("Cuota", "Invoice"), cls: 'bg-anil-100 text-anil-700' },
};
const METHOD: Record<string, string> = { CARD: 'Tarjeta', NEQUI: 'Nequi', PSE: 'PSE', DAVIPLATA: 'Daviplata', BANCOLOMBIA_TRANSFER: 'Bancolombia', TRANSFERENCIA: 'Transferencia', WOMPI: 'Wompi', EFECTIVO: 'Efectivo' };

export function Avatar({ name, className }: { name: string; className?: string }) {
  const palette = ['bg-naranja-100 text-naranja-800', 'bg-selva-100 text-selva-800', 'bg-anil-100 text-anil-700', 'bg-miel-100 text-[#7a5600]'];
  const idx = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % palette.length;
  return (
    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ring-2 ring-white', palette[idx], className)} aria-hidden>
      {initials(name) || '·'}
    </span>
  );
}

export function AvatarStack({ names, total }: { names: string[]; total?: number }) {
  const shown = names.slice(0, 4);
  const extra = (total ?? names.length) - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((n, i) => <Avatar key={`${n}${i}`} name={n} className={i ? '-ml-2.5' : ''} />)}
      {extra > 0 && <span className="-ml-2.5 grid h-9 min-w-9 place-items-center rounded-full bg-selva-950 px-1.5 text-xs font-bold text-white ring-2 ring-white">+{extra}</span>}
    </div>
  );
}

/** Historial de pagos (nombre, fecha, hora, estado, monto). */
export async function MoneyTable({ rows, whoLabel = 'Cliente', empty }: { rows: MoneyRow[]; whoLabel?: string; empty?: string }) {
  const tr = await getTr();
  empty ??= tr("Aún no hay pagos registrados.", "No payments recorded yet.");
  if (!rows.length) return <p className="py-6 text-center text-sm text-pizarra">{empty}</p>;
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="text-[11px] tracking-wide text-pizarra uppercase">
            <th className="px-2 pb-2 font-semibold">{whoLabel}</th>
            <th className="px-2 pb-2 font-semibold">{tr("Fecha", "Date")}</th>
            <th className="hidden px-2 pb-2 font-semibold 2xl:table-cell">{tr("Hora", "Time")}</th>
            <th className="px-2 pb-2 font-semibold">{tr("Estado", "Status")}</th>
            <th className="px-2 pb-2 text-right font-semibold">{tr("Monto", "Amount")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.kind}${r.id}`} className="border-t border-selva-900/5">
              <td className="px-2 py-2.5">
                <div className="flex items-center gap-3">
                  <Avatar name={r.who} />
                  <div className="max-w-[15rem] min-w-0 xl:max-w-[18rem]">
                    <p className="truncate font-semibold text-selva-900">{r.who}</p>
                    <p className="flex items-center gap-1.5 truncate text-xs text-pizarra">
                      <span className={cn('rounded px-1.5 py-px text-[10px] font-semibold', KIND[r.kind].cls)}>{tr(KIND[r.kind].label)}</span>
                      <span className="truncate">{r.title}</span>
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-2 py-2.5 whitespace-nowrap text-pizarra">{formatDate(r.at, tr.idioma)}<span className="block text-[11px] 2xl:hidden">{formatTime(r.at, tr.idioma)}</span></td>
              <td className="hidden px-2 py-2.5 whitespace-nowrap text-pizarra 2xl:table-cell">{formatTime(r.at, tr.idioma)}</td>
              <td className="px-2 py-2.5"><StatusDot status={r.status} /></td>
              <td className="px-2 py-2.5 text-right">
                <p className="font-bold whitespace-nowrap text-selva-900 tabular-nums">{fullCOP(r.amountCop)}</p>
                {r.method && <p className="text-[11px] text-pizarra">{METHOD[r.method] ?? r.method}</p>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Lista ordenada con barra proporcional (ranking de destinos, experiencias…). */
export async function RankList({ items, format = 'cop' }: { items: Array<{ label: string; value: number; sub?: string; href?: string }>; format?: 'cop' | 'int' }) {
  const tr = await getTr();
  const max = Math.max(...items.map((i) => i.value), 1);
  if (!items.length) return <p className="py-4 text-sm text-pizarra">{tr("Sin datos en el periodo.", "No data for this period.")}</p>;
  return (
    <ol className="space-y-3.5">
      {items.map((it, i) => (
        <li key={it.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="text-xs font-bold text-pizarra tabular-nums">{i + 1}</span>
              {it.href ? <Link href={it.href} className="truncate font-medium text-selva-900 hover:underline">{it.label}</Link> : <span className="truncate font-medium text-selva-900">{it.label}</span>}
            </span>
            <span className="shrink-0 font-bold text-selva-900 tabular-nums">{format === 'cop' ? compactCOP(it.value) : it.value}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-arena">
            <div className="h-2 rounded-full bg-gradient-to-r from-naranja-400 to-naranja-600" style={{ width: `${Math.max(3, (it.value / max) * 100)}%` }} />
          </div>
          {it.sub && <p className="mt-1 text-[11px] text-pizarra">{it.sub}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Mosaico de pendientes: se resalta cuando hay algo por atender. */
export function QueueTile({ href, n, label, icon: Icon, hint }: { href: string; n: number; label: string; icon: LucideIcon; hint?: string }) {
  return (
    <Link href={href} className={cn('group flex items-center gap-3 rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-suave', n ? 'border-naranja-200 bg-naranja-50/70' : 'border-selva-900/8 bg-white')}>
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', n ? 'bg-naranja-500 text-tinta' : 'bg-arena text-pizarra')}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-tight font-semibold text-selva-900">{label}</span>
        {hint && <span className="block truncate text-[11px] text-pizarra">{hint}</span>}
      </span>
      <span className={cn('text-xl font-bold tabular-nums', n ? 'text-naranja-700' : 'text-pizarra/60')}>{n}</span>
    </Link>
  );
}

export async function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'xs' }) {
  const tr = await getTr();
  const s = size === 'sm' ? 'h-4 w-4' : 'h-3 w-3';
  return (
    <span className="inline-flex" aria-label={tr(`${value} de 5 estrellas`, `${value} out of 5 stars`)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(s, i <= Math.round(value) ? 'fill-miel-500 text-miel-500' : 'fill-arena text-arena')} aria-hidden />
      ))}
    </span>
  );
}

/** Barra segmentada de composición (p. ej. ingresos por fuente) con leyenda y valores. */
export function SplitBar({ parts, format = 'cop' }: { parts: Array<{ label: string; value: number; color: string }>; format?: 'cop' | 'int' }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-arena">
        {parts.filter((p) => p.value > 0).map((p) => <div key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />)}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
            <span className="flex min-w-0 items-center gap-2 text-pizarra"><span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} aria-hidden />{p.label}</span>
            <span className="ml-auto shrink-0 font-semibold whitespace-nowrap text-selva-900 tabular-nums">{format === 'cop' ? compactCOP(p.value) : p.value} <span className="text-xs font-normal text-pizarra">({Math.round((p.value / total) * 100)} %)</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
