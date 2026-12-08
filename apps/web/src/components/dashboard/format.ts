import { formatCOP } from '@travelcol/contracts';

/**
 * Colores de la marca (copia de los tokens de app/globals.css) para SVG y estilos en línea,
 * donde las clases de Tailwind no llegan. Si cambia un token allá, cámbialo aquí.
 */
export const BRAND = {
  naranja400: '#f9a05a',
  naranja600: '#e0762a',
  anil600: '#5f59b5',
  selva600: '#3a7a72',
  selva950: '#10302d',
  tierra600: '#c2561a',
  anil700: '#48439a',
} as const;

/**
 * Series de las gráficas, solo con colores de la marca y en orden fijo: naranja · añil · selva.
 * Naranja + añil pasan todas las pruebas de daltonismo y contraste; selva (3.ª serie) es más apagado,
 * por eso toda gráfica lleva leyenda, separación entre segmentos y detalle al pasar el cursor.
 */
export const SERIES_COLORS = [BRAND.naranja600, BRAND.anil600, BRAND.selva600] as const;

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
