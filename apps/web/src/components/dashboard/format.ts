import { formatCOP } from '@travelcol/contracts';

/**
 * Paleta categórica validada (claridad, croma, separación para daltonismo y contraste sobre blanco):
 * naranja · verde azulado · añil. El orden es fijo: la serie 1 siempre es naranja.
 * Vive aquí (no en charts.tsx) para poder usarse también desde componentes de servidor.
 */
export const SERIES_COLORS = ['#e0762a', '#00917f', '#6f68c9'] as const;

/** Separadores fijos (no dependen del ICU del navegador ni de Node): evita diferencias de hidratación. */
function decimal(n: number, digits = 1) {
  const s = n.toFixed(digits).replace(/\.0+$/, '');
  return s.replace('.', ',');
}

export function thousands(n: number) {
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** $4,5 M · $820 mil · $35.000 */
export function compactCOP(n: number) {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}$${decimal(a / 1e9)} mil M`;
  if (a >= 1e6) return `${sign}$${decimal(a / 1e6)} M`;
  if (a >= 1e4) return `${sign}$${Math.round(a / 1e3)} mil`;
  return `${sign}$${thousands(a)}`;
}

export const fullCOP = (n: number) => `$${thousands(n)}`;
export { formatCOP };

export type ValueFormat = 'cop' | 'int';
export const fmtValue = (n: number, f: ValueFormat, compact = true) => (f === 'cop' ? (compact ? compactCOP(n) : fullCOP(n)) : thousands(n));

export const pct = (n: number) => `${decimal(n)} %`;

export function deltaText(d: number | null) {
  if (d === null) return 'nuevo';
  return `${d > 0 ? '+' : d < 0 ? '−' : ''}${decimal(Math.abs(d))} %`;
}

/** Iniciales para avatares: "Laura Gómez (demo)" → "LG". */
export function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function hoursText(h: number | null) {
  if (h === null) return '—';
  if (h < 1) return 'menos de 1 h';
  if (h < 48) return `${h} h`;
  return `${Math.round(h / 24)} días`;
}
