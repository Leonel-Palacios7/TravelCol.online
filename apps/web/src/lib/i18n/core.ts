import { EN, PATRONES_EN } from './en';

/** Idiomas de la interfaz. El español es el original; el inglés se busca en `EN` por el texto en español. */
export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const COOKIE_IDIOMA = 'tc_idioma';

export type Vars = Record<string, string | number>;
export type T = (texto: string, vars?: Vars) => string;

export function esIdioma(v: unknown): v is Idioma {
  return v === 'es' || v === 'en';
}

/**
 * Traduce un texto escrito en español. Si falta la traducción, se muestra el español (nunca una
 * clave vacía). Las variables van entre llaves: t('{n} negocios', { n: 3 }).
 */
export function traductor(idioma: Idioma): T {
  return (texto, vars) => {
    let s = idioma === 'en' ? (EN[texto] ?? patron(texto)) : texto;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

/** Textos con números u otras partes variables (mensajes de validación, sobre todo). */
function patron(texto: string): string {
  for (const [re, en] of PATRONES_EN) if (re.test(texto)) return texto.replace(re, en);
  return texto;
}

/** Configuración regional para fechas y números. */
export const LOCALE: Record<Idioma, string> = { es: 'es-CO', en: 'en-US' };

const DIAS_EN: Record<string, string> = {
  lunes: 'Monday', martes: 'Tuesday', miércoles: 'Wednesday', jueves: 'Thursday', viernes: 'Friday', sábado: 'Saturday', domingo: 'Sunday',
};

/**
 * Traduce los textos de horario que arma @travelcol/contracts ("Abierto · cierra a las 8:00 p. m.",
 * "Cerrado · abre el lunes a las 7:00 a. m.", "Lunes", "7:00 a. m. – 8:00 p. m."...).
 */
export function horario(idioma: Idioma, s: string): string {
  if (idioma === 'es') return s;
  return s
    .replace(/(\d{1,2}:\d{2}) a\. m\./g, '$1 a.m.')
    .replace(/(\d{1,2}:\d{2}) p\. m\./g, '$1 p.m.')
    .replace('Abierto las 24 horas', 'Open 24 hours')
    .replace(/^Abierto · cierra a las /, 'Open · closes at ')
    .replace(/^Cerrado · abre hoy a las /, 'Closed · opens today at ')
    .replace(/^Cerrado · abre mañana a las /, 'Closed · opens tomorrow at ')
    .replace(/^Cerrado · abre el (\p{L}+) a las /u, (_, d: string) => `Closed · opens ${DIAS_EN[d.toLowerCase()] ?? d} at `)
    .replace(/^Cerrado$/, 'Closed')
    .replace('Abierto 24 horas', 'Open 24 hours')
    .replace(/^(\p{L}+)$/u, (m) => DIAS_EN[m.toLowerCase()] ?? m);
}
