'use client';

import { useId, useMemo, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import type { SeriesPoint, SeriesSet } from '@/lib/dashboard-types';
import { cn } from '@/lib/cn';
import { BRAND, SERIES_COLORS, fmtValue, type ValueFormat } from './format';


export interface Metric {
  key: string;
  label: string;
  color?: string;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function Legend({ metrics }: { metrics: Metric[] }) {
  if (metrics.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-pizarra">
      {metrics.map((m, i) => (
        <li key={m.key} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: m.color ?? SERIES_COLORS[i] }} aria-hidden />
          {m.label}
        </li>
      ))}
    </ul>
  );
}

function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-arena p-1 text-xs font-semibold">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn('rounded-full px-3 py-1.5 transition-colors', value === v ? 'bg-white text-selva-900 shadow-sm' : 'text-pizarra hover:text-selva-900')}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/**
 * Barras apiladas con selector Mensual/Semanal. Pasa el cursor (o el foco) por una barra para ver el detalle;
 * sin interacción se resalta el periodo con el valor más alto.
 */
export function TrendBars({
  series, metrics, format = 'cop', height = 220, title, subtitle, mode = 'stack', headline,
}: { series: SeriesSet; metrics: Metric[]; format?: ValueFormat; height?: number; title: string; subtitle?: string; mode?: 'stack' | 'group'; headline?: string }) {
  const tr = useTr();
  const [range, setRange] = useState<'monthly' | 'weekly'>('monthly');
  const [hover, setHover] = useState<number | null>(null);
  const points = series[range];
  const totals = points.map((p) => metrics.reduce((a, m) => a + (p.values[m.key] ?? 0), 0));
  const tallest = points.map((p, i) => (mode === 'group' ? Math.max(...metrics.map((m) => p.values[m.key] ?? 0)) : totals[i]!));
  const max = niceMax(Math.max(...tallest, 0));
  const peak = totals.indexOf(Math.max(...totals));
  const active = hover;
  // En barras agrupadas las series no se suman: el titular resume la primera serie.
  const sum = mode === 'group' ? points.reduce((a, p) => a + (p.values[metrics[0]!.key] ?? 0), 0) : totals.reduce((a, b) => a + b, 0);
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-pizarra">{title}</h3>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-selva-900">
            {fmtValue(sum, format)}
            <span className="ml-2 text-xs font-medium text-pizarra">{headline ? `${headline} · ` : ''}{range === 'monthly' ? 'últimos 12 meses' : 'últimas 12 semanas'}</span>
          </p>
          {subtitle && <p className="text-xs text-pizarra">{subtitle}</p>}
        </div>
        <Toggle label={tr("Periodo de la gráfica", "Chart period")} value={range} onChange={(v) => { setRange(v); setHover(null); }} options={[['monthly', 'Mensual'], ['weekly', 'Semanal']]} />
      </div>
      <div className="relative" style={{ height }}>
        {/* Rejilla recesiva */}
        {ticks.map((t) => (
          <div key={t} className="absolute right-0 left-12 border-t border-dashed border-selva-900/8" style={{ top: `${(1 - t) * 100}%` }}>
            <span className="absolute -top-2 -left-12 w-10 text-right text-[10px] text-pizarra/80 tabular-nums">{fmtValue(max * t, format)}</span>
          </div>
        ))}
        <div className="absolute inset-0 left-12 flex items-end gap-[6px] sm:gap-2" onMouseLeave={() => setHover(null)}>
          {points.map((p, i) => {
            const isActive = active === i;
            return (
              <button
                key={p.key}
                type="button"
                className="group relative flex h-full flex-1 cursor-default flex-col justify-end outline-none"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${p.label}: ${metrics.map((m) => `${m.label} ${fmtValue(p.values[m.key] ?? 0, format, false)}`).join(', ')}`}
              >
                {mode === 'group' ? (
                  <div className="flex h-full w-full items-end justify-center gap-[2px]">
                    {metrics.map((m, k) => (
                      <div
                        key={m.key}
                        className={cn('w-full max-w-4 rounded-t-[4px] transition-opacity', hover !== null && !isActive && 'opacity-45')}
                        style={{ height: `${((p.values[m.key] ?? 0) / max) * 100}%`, minHeight: (p.values[m.key] ?? 0) ? 3 : 0, background: m.color ?? SERIES_COLORS[k] }}
                      />
                    ))}
                  </div>
                ) : (
                <div className="flex w-full flex-col-reverse gap-[2px]" style={{ height: `${(totals[i]! / max) * 100}%` }}>
                  {metrics.map((m, k) => {
                    const v = p.values[m.key] ?? 0;
                    if (!v) return null;
                    const top = metrics.slice(k + 1).every((n) => !(p.values[n.key] ?? 0));
                    return (
                      <div
                        key={m.key}
                        className={cn('w-full transition-opacity', top && 'rounded-t-[6px]', hover !== null && !isActive && 'opacity-45')}
                        style={{ flexGrow: v, flexBasis: 0, minHeight: 3, background: m.color ?? SERIES_COLORS[k] }}
                      />
                    );
                  })}
                </div>
                )}
                {isActive && totals[i]! > 0 && (
                  <div
                    className={cn(
                      'pointer-events-none absolute z-10 rounded-xl bg-selva-950 px-3 py-2 text-left text-[11px] whitespace-nowrap text-white shadow-lg',
                      i < 2 ? 'left-0' : i > points.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                    )}
                    style={{ bottom: `calc(${Math.min(62, (tallest[i]! / max) * 100)}% + 8px)` }}
                  >
                    <p className="font-semibold">{p.label}</p>
                    {metrics.length > 1 && metrics.map((m, k) => (
                      <p key={m.key} className="flex items-center gap-1.5 text-white/80">
                        <span className="h-2 w-2 rounded-sm" style={{ background: m.color ?? SERIES_COLORS[k] }} />
                        {m.label}: <span className="font-semibold text-white">{fmtValue(p.values[m.key] ?? 0, format, false)}</span>
                      </p>
                    ))}
                    {(mode === 'stack' || metrics.length === 1) && <p className="text-sm font-bold">{fmtValue(totals[i]!, format, false)}</p>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 ml-12 flex gap-[6px] sm:gap-2">
        {points.map((p, i) => (
          <span key={p.key} className={cn('min-w-0 flex-1 text-center text-[10px] text-pizarra', (active ?? peak) === i && 'font-bold text-selva-900', range === 'weekly' && i % 2 === 1 && 'max-sm:invisible')}>
            {p.label}
          </span>
        ))}
      </div>
      <div className="mt-3"><Legend metrics={metrics} /></div>
    </div>
  );
}

/** Área con línea de 2 px y cruz de lectura. Para tendencias diarias (30 puntos). */
export function AreaTrend({
  points, metric, format = 'cop', height = 120, color = SERIES_COLORS[0], tone = 'light',
}: { points: SeriesPoint[]; metric: string | string[]; format?: ValueFormat; height?: number; color?: string; tone?: 'light' | 'dark' }) {
  const id = useId().replace(/:/g, '');
  const tr = useTr();
  const [hover, setHover] = useState<number | null>(null);
  const metricKey = Array.isArray(metric) ? metric.join('|') : metric;
  const values = useMemo(() => {
    const keys = metricKey.split('|');
    return points.map((p) => keys.reduce((a, k) => a + (p.values[k] ?? 0), 0));
  }, [points, metricKey]);
  const max = Math.max(...values, 1) * 1.1;
  const W = 300;
  const H = 100;
  const x = (i: number) => (points.length < 2 ? W / 2 : (i / (points.length - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
  const area = `${line} L${W},${H} L0,${H} Z`;
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };
  const dark = tone === 'dark';
  return (
    <div className="relative" style={{ height }} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label={tr(`Tendencia diaria: ${points[0]?.label ?? ''} a ${points.at(-1)?.label ?? ''}, máximo ${fmtValue(Math.max(...values, 0), format, false)}`, `Daily trend: ${points[0]?.label ?? ''} to ${points.at(-1)?.label ?? ''}, maximum ${fmtValue(Math.max(...values, 0), format, false)}`)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={dark ? 0.45 : 0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#g${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {hover !== null && (
        <>
          <div className={cn('pointer-events-none absolute top-0 bottom-0 w-px', dark ? 'bg-white/40' : 'bg-selva-900/25')} style={{ left: `${(x(hover) / W) * 100}%` }} />
          <div
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(values[hover]!) / H) * 100}%`, background: color, borderColor: dark ? BRAND.selva950 : '#fff' }}
          />
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-lg bg-selva-950 px-2.5 py-1.5 text-[11px] whitespace-nowrap text-white shadow-lg ring-1 ring-white/10"
            style={{ left: `${Math.min(80, Math.max(20, (x(hover) / W) * 100))}%`, transform: 'translate(-50%, -100%)' }}
          >
            <span className="text-white/70">{points[hover]!.label}</span> · <span className="font-bold">{fmtValue(values[hover]!, format, false)}</span>
          </div>
        </>
      )}
    </div>
  );
}

/** Anillo de progreso para un único porcentaje (ocupación, aprobación). */
export function Ring({ value, label, size = 120, color = BRAND.selva600 }: { value: number | null; label: string; size?: number; color?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" className="text-arena" strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <div className="absolute text-center">
        <p className="text-xl font-bold text-selva-900">{value === null ? '—' : `${String(value).replace('.', ',')} %`}</p>
        <p className="text-[10px] font-medium tracking-wide text-pizarra uppercase">{label}</p>
      </div>
    </div>
  );
}
