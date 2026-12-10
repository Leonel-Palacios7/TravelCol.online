import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE_IDIOMA, esIdioma, traductor, type Idioma, type T } from './core';

/** Idioma elegido por el visitante (cookie). Por defecto, español. */
export async function getIdioma(): Promise<Idioma> {
  const v = (await cookies()).get(COOKIE_IDIOMA)?.value;
  return esIdioma(v) ? v : 'es';
}

export async function getT(): Promise<T> {
  return traductor(await getIdioma());
}
