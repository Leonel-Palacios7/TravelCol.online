/** Idiomas de la interfaz. El contenido que escriben los negocios (nombres, descripciones) no se traduce. */
export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const COOKIE_IDIOMA = 'tc_idioma';
export const LANG_HTML: Record<Idioma, string> = { es: 'es-CO', en: 'en' };
export const esIdioma = (v: unknown): v is Idioma => v === 'es' || v === 'en';

/** Traducción en línea: el texto en español y su versión en inglés quedan juntos en el código. */
export type Par = readonly [es: string, en: string];
/** Texto bilingüe para datos fuera de un componente: `titulo: par('Hola', 'Hello')`. */
export const par = (es: string, en: string): Par => [es, en];
export interface Tr {
  (es: string, en: string): string;
  (texto: Par): string;
  /** Idioma activo, para formatear fechas: `formatDate(iso, tr.idioma)`. */
  readonly idioma: Idioma;
}
export const traductor = (idioma: Idioma): Tr =>
  Object.assign((a: string | Par, b?: string) => (typeof a === 'string' ? (idioma === 'en' ? (b ?? a) : a) : a[idioma === 'en' ? 1 : 0]), { idioma }) as Tr;
/** Configuración regional para fechas y números según el idioma. */
export const LOCALE: Record<Idioma, string> = { es: 'es-CO', en: 'en-US' };
