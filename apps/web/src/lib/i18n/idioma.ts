/** Idiomas de la interfaz. El contenido que escriben los negocios (nombres, descripciones) no se traduce. */
export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const COOKIE_IDIOMA = 'tc_idioma';
export const LANG_HTML: Record<Idioma, string> = { es: 'es-CO', en: 'en' };
export const esIdioma = (v: unknown): v is Idioma => v === 'es' || v === 'en';
