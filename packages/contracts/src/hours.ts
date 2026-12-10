/**
 * Horario semanal estructurado de un negocio.
 *
 * Cada franja indica el día (0 = domingo … 6 = sábado, como Date#getDay) y la hora de apertura y
 * cierre en formato 24 h "HH:MM". Un día sin franjas está cerrado. Si el cierre es menor o igual a
 * la apertura, la franja termina al día siguiente (por ejemplo, 18:00–02:00).
 *
 * Colombia no tiene horario de verano: la hora local es siempre UTC−5.
 */


export interface TimeRange {
  day: number;
  open: string;
  close: string;
}
export type WeeklyHours = TimeRange[];

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;
export const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
/** Idioma de los textos de horario (la web en inglés pasa 'en'). */
export type HoursLang = 'es' | 'en';
/** Orden de presentación: de lunes a domingo. */
export const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0] as const;

const BOGOTA_OFFSET_MIN = -5 * 60;
const SEMANA = 7 * 24 * 60;

const minutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Minuto de la semana (0 = domingo 00:00) en hora de Colombia. */
function minutoSemana(fecha: Date) {
  const local = new Date(fecha.getTime() + BOGOTA_OFFSET_MIN * 60_000);
  return local.getUTCDay() * 1440 + local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** Intervalos [inicio, fin) en minutos de la semana; los que cruzan la medianoche del sábado se parten. */
function intervalos(hours: WeeklyHours): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const r of hours) {
    const a = r.day * 1440 + minutos(r.open);
    // "23:59" se entiende como fin del día (24:00): así "00:00–23:59" todos los días es abierto 24 horas.
    let b = r.day * 1440 + (r.close === '23:59' ? 1440 : minutos(r.close));
    if (b <= a) b += 1440;
    if (b > SEMANA) {
      out.push([a, SEMANA], [0, b - SEMANA]);
    } else out.push([a, b]);
  }
  return out.sort((x, y) => x[0] - y[0]);
}

export function isOpenAt(hours: WeeklyHours | null | undefined, fecha: Date): boolean {
  if (!hours?.length) return false;
  const t = minutoSemana(fecha);
  return intervalos(hours).some(([a, b]) => t >= a && t < b);
}

/** "7:00 a. m.", "12:30 p. m." */
export function formatHora(hhmm: string, lang: HoursLang = 'es') {
  const h = Number(hhmm.slice(0, 2));
  const m = hhmm.slice(3, 5);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  if (lang === 'en') return `${h12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

const aHHMM = (min: number) => `${String(Math.floor((min % 1440) / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export interface OpenStatus {
  open: boolean;
  /** Texto corto: "Abierto · cierra a las 8:00 p. m." o "Cerrado · abre mañana a las 7:00 a. m." */
  label: string;
}

/**
 * Estado del negocio en un momento dado, con la próxima apertura o cierre. Devuelve null si el
 * negocio no ha cargado su horario estructurado.
 */
export function openStatus(hours: WeeklyHours | null | undefined, fecha: Date, lang: HoursLang = 'es'): OpenStatus | null {
  const en = lang === 'en';
  if (!hours?.length) return null;
  const t = minutoSemana(fecha);
  const ivs = intervalos(hours);
  // Une intervalos contiguos (p. ej. 22:00–24:00 y 00:00–02:00) para dar el cierre real.
  const unidos: Array<[number, number]> = [];
  for (const [a, b] of ivs) {
    const ult = unidos[unidos.length - 1];
    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b);
    else unidos.push([a, b]);
  }
  const abierto = unidos.find(([a, b]) => t >= a && t < b);
  if (abierto) {
    let fin = abierto[1];
    // Si cierra justo a la medianoche del sábado y abre el domingo a las 00:00, sigue abierto.
    if (fin === SEMANA && unidos[0]?.[0] === 0) fin = SEMANA + unidos[0][1];
    if (fin - t >= SEMANA) return { open: true, label: en ? 'Open 24 hours' : 'Abierto las 24 horas' };
    const cierra = formatHora(aHHMM(fin % SEMANA), lang);
    return { open: true, label: en ? `Open · closes at ${cierra}` : `Abierto · cierra a las ${cierra}` };
  }
  const prox = unidos.find(([a]) => a > t) ?? (unidos[0] ? [unidos[0][0] + SEMANA, 0] : null);
  if (!prox) return { open: false, label: en ? 'Closed' : 'Cerrado' };
  const inicio = prox[0];
  const diaHoy = Math.floor(t / 1440);
  const diaAbre = Math.floor(inicio / 1440);
  const hora = formatHora(aHHMM(inicio % 1440), lang);
  const dif = diaAbre - diaHoy;
  if (en) {
    const when = dif === 0 ? `today at ${hora}` : dif === 1 ? `tomorrow at ${hora}` : `${DAYS_EN[diaAbre % 7]} at ${hora}`;
    return { open: false, label: `Closed · opens ${when}` };
  }
  const cuando = dif === 0 ? `hoy a las ${hora}` : dif === 1 ? `mañana a las ${hora}` : `el ${DIAS[diaAbre % 7]!.toLowerCase()} a las ${hora}`;
  return { open: false, label: `Cerrado · abre ${cuando}` };
}

/** Filas para mostrar el horario de lunes a domingo. */
export function hoursTable(hours: WeeklyHours | null | undefined, lang: HoursLang = 'es'): Array<{ day: number; name: string; text: string }> {
  const en = lang === 'en';
  return ORDEN_SEMANA.map((d) => {
    const rs = (hours ?? []).filter((r) => r.day === d).sort((a, b) => a.open.localeCompare(b.open));
    return {
      day: d,
      name: (en ? DAYS_EN : DIAS)[d]!,
      text: rs.length ? rs.map((r) => (r.open === '00:00' && r.close === '23:59' ? (en ? 'Open 24 hours' : 'Abierto 24 horas') : `${formatHora(r.open, lang)} – ${formatHora(r.close, lang)}`)).join(', ') : en ? 'Closed' : 'Cerrado',
    };
  });
}

/** Día de la semana (0–6) en Colombia, para resaltar "hoy". */
export function diaEnColombia(fecha: Date) {
  return Math.floor(minutoSemana(fecha) / 1440);
}

/** Formato de schema.org (OpeningHoursSpecification) para los datos estructurados. */
export function hoursJsonLd(hours: WeeklyHours | null | undefined) {
  const nombres = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return (hours ?? []).map((r) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: `https://schema.org/${nombres[r.day]}`,
    opens: r.open,
    closes: r.close,
  }));
}
