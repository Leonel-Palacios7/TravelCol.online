/**
 * Días festivos de Colombia (Ley 51 de 1983, "Ley Emiliani") y cálculo de días hábiles.
 * Fechas en formato YYYY-MM-DD, calendario civil de Colombia (UTC-5, sin horario de verano).
 */

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Domingo de Pascua (algoritmo anónimo gregoriano). Devuelve [mes, día]. */
function pascua(y: number): [number, number] {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return [mes, dia];
}

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const fmt = (dt: Date) => iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
const masDias = (dt: Date, n: number) => new Date(dt.getTime() + n * 86_400_000);
/** Traslada al lunes siguiente si no cae en lunes (Ley Emiliani). */
const alLunes = (dt: Date) => masDias(dt, (8 - dt.getUTCDay()) % 7);

const cache = new Map<number, Set<string>>();

export function festivosColombia(y: number): Set<string> {
  const hit = cache.get(y);
  if (hit) return hit;
  const fijos = [utc(y, 1, 1), utc(y, 5, 1), utc(y, 7, 20), utc(y, 8, 7), utc(y, 12, 8), utc(y, 12, 25)];
  const trasladables = [utc(y, 1, 6), utc(y, 3, 19), utc(y, 6, 29), utc(y, 8, 15), utc(y, 10, 12), utc(y, 11, 1), utc(y, 11, 11)].map(alLunes);
  const [pm, pd] = pascua(y);
  const p = utc(y, pm, pd);
  const pascuales = [masDias(p, -3), masDias(p, -2), alLunes(masDias(p, 39)), alLunes(masDias(p, 60)), alLunes(masDias(p, 68))];
  const set = new Set([...fijos, ...trasladables, ...pascuales].map(fmt));
  cache.set(y, set);
  return set;
}

/** true si la fecha (YYYY-MM-DD) es sábado, domingo o festivo en Colombia. */
export function esDiaNoHabil(fecha: string): boolean {
  const [y, m, d] = fecha.split('-').map(Number) as [number, number, number];
  const dt = utc(y, m, d);
  const dow = dt.getUTCDay();
  return dow === 0 || dow === 6 || festivosColombia(y).has(fecha);
}

/** Fecha civil en Colombia (UTC-5) de un instante. */
export function fechaColombia(instante: Date): string {
  return fmt(new Date(instante.getTime() - 5 * 3_600_000));
}

/**
 * Suma n días hábiles a la fecha de radicación (el día de radicación no cuenta).
 * Devuelve la fecha límite (YYYY-MM-DD) en Colombia.
 */
export function sumarDiasHabiles(desde: Date, n: number): string {
  const [y, m, d] = fechaColombia(desde).split('-').map(Number) as [number, number, number];
  let dt = utc(y, m, d);
  let faltan = n;
  while (faltan > 0) {
    dt = masDias(dt, 1);
    if (!esDiaNoHabil(fmt(dt))) faltan--;
  }
  return fmt(dt);
}

/**
 * Plazo legal de respuesta en días hábiles por tipo de PQR:
 * peticiones (Ley 1755 de 2015, art. 14 y 32), quejas y reclamos de consumo (Ley 1480 de 2011, art. 58),
 * consultas de datos personales (Ley 1581 de 2012, art. 14: 10 días). Sugerencias: plazo interno.
 */
export const PLAZO_PQR_DIAS: Record<'PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA' | 'DATOS_PERSONALES', number> = {
  PETICION: 15,
  QUEJA: 15,
  RECLAMO: 15,
  SUGERENCIA: 15,
  DATOS_PERSONALES: 10,
};
