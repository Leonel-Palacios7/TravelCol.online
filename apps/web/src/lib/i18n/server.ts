import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE_IDIOMA, esIdioma, traductor, type Idioma } from './idioma';
import { DICCIONARIOS, type Diccionario } from './diccionario';

/** Idioma elegido por la persona (cookie). Por defecto, español. */
export async function getIdioma(): Promise<Idioma> {
  const v = (await cookies()).get(COOKIE_IDIOMA)?.value;
  return esIdioma(v) ? v : 'es';
}

export async function getT(): Promise<Diccionario> {
  return DICCIONARIOS[await getIdioma()];
}

/** Traductor en línea para componentes de servidor: `tr('Hola', 'Hello')`. */
export async function getTr() {
  return traductor(await getIdioma());
}
