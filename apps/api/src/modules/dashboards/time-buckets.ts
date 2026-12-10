/**
 * Cubetas de tiempo en hora de Colombia (UTC−5, sin horario de verano).
 * Las claves coinciden con `to_char(date_trunc(unidad, ts AT TIME ZONE 'America/Bogota'), 'YYYY-MM-DD')`.
 */
export type Unit = 'day' | 'week' | 'month';

const OFFSET = 5 * 3_600_000;
const DAY = 86_400_000;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Fecha "de pared" en Bogotá representada con getters UTC. */
const local = (t: number) => new Date(t - OFFSET);
const key = (d: Date) => d.toISOString().slice(0, 10);

/** Inicio (instante real) del día de Bogotá que contiene `t`. */
export function startOfDay(t: number) {
  const d = local(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + OFFSET;
}

export function startOfMonth(t: number, monthsBack = 0) {
  const d = local(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - monthsBack, 1) + OFFSET;
}

/** Claves de las últimas `n` cubetas (la última es la actual), en orden cronológico. */
export function bucketKeys(unit: Unit, n: number, now = Date.now()): string[] {
  const out: string[] = [];
  const today = local(startOfDay(now));
  for (let i = n - 1; i >= 0; i--) {
    if (unit === 'month') out.push(key(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1))));
    else if (unit === 'week') {
      const monday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - ((today.getUTCDay() + 6) % 7) * DAY;
      out.push(key(new Date(monday - i * 7 * DAY)));
    } else out.push(key(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - i * DAY)));
  }
  return out;
}

/** Instante real en que empieza la primera cubeta. */
export const bucketStart = (k: string) => new Date(Date.parse(`${k}T00:00:00Z`) + OFFSET);

export function bucketLabel(unit: Unit, k: string) {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  if (unit === 'month') return m === 1 ? `${MESES[0]} ${String(y).slice(2)}` : MESES[m - 1]!;
  return `${d} ${MESES[m - 1]}`;
}

export interface SeriesPoint {
  key: string;
  label: string;
  values: Record<string, number>;
}

/** Combina varias series {clave → valor} en puntos con todas las claves, rellenando con cero. */
export function mergeSeries(unit: Unit, keys: string[], series: Record<string, Map<string, number>>): SeriesPoint[] {
  return keys.map((k) => ({
    key: k,
    label: bucketLabel(unit, k),
    values: Object.fromEntries(Object.entries(series).map(([name, m]) => [name, m.get(k) ?? 0])),
  }));
}

/** Variación porcentual con un decimal; null si no hay base de comparación. */
export function delta(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}
