/**
 * Fotografías de Unsplash usadas en el sitio (licencia Unsplash: uso comercial gratuito, sin
 * atribución obligatoria; la damos igual en /creditos). Se sirven por el optimizador de
 * next/image (formatos AVIF/WebP y tamaños por dispositivo), así que el navegador solo habla
 * con nuestro dominio y la CSP no necesita orígenes externos.
 *
 * Para cambiar una foto: reemplaza el id (la parte "photo-…" de la URL de images.unsplash.com),
 * el texto alternativo y el autor.
 */
export interface Foto {
  id: string;
  alt: string;
  autor: string;
  /** Página de la foto en Unsplash, para los créditos. */
  pagina: string;
}

const UNSPLASH = 'https://images.unsplash.com/';

/** URL base de la foto; next/image añade ancho y calidad. */
export function fotoUrl(f: Foto, ancho = 1600): string {
  return `${UNSPLASH}${f.id}?auto=format&fit=crop&w=${ancho}&q=75`;
}

const u = (id: string, alt: string, autor: string, pagina = 'https://unsplash.com'): Foto => ({ id, alt, autor, pagina });

export const FOTOS = {
  heroe: u('photo-1532443603613-61fa154742cd', 'Montañas cubiertas de niebla con palmas altas en un valle verde', 'Fernanda Fierro'),
  atardecerMontanas: u('photo-1599651317690-b0283c307261', 'Árboles y montañas al atardecer', 'Niels van Altena'),
  cascada: u('photo-1511936606692-5e0d73f6b638', 'Cascada que cae entre la vegetación de un bosque', 'Nathan Ziemanski'),
  cascadaRoca: u('photo-1523952578875-e6bb18b26645', 'Persona de pie sobre una roca frente a una cascada', 'Oliver Sjöström'),
  cascadaTropical: u('photo-1669694841884-95d35a6bc287', 'Cascada en una zona tropical', 'tatonomusic'),
  canaAzucar: u('photo-1794391805265-6d2e7e7e4828', 'Persona cosechando caña de azúcar en un campo', 'proudlyswazi'),
  cafe: u('photo-1781900589073-d3bbf312d713', 'Granos de café rojos y verdes en la rama', 'Diego Castañeda'),
  fincaPiscina: u('photo-1684226910423-a4eb43a03257', 'Casa de campo con piscina rodeada de vegetación', 'Daniel Pelaez Duque'),
  colibri: u('photo-1635604133914-e68aa11e99a5', 'Colibrí suspendido en el aire junto a una flor naranja', 'Dulcey Lima'),
  pueblo: u('photo-1780981730518-126593ec063f', 'Calle empinada de un pueblo con casas blancas y tejados rojos', 'Timothy Cohen'),
  calleColonial: u('photo-1534943441045-1009d7cb0bb9', 'Calle angosta con casas coloniales y una torre de iglesia', 'Ricardo Gomez Angel'),
  sendero: u('photo-1562593028-1fe2d15bde36', 'Caminante en un sendero entre árboles', 'Josh Hild'),
  parapente: u('photo-1471247511763-88a722fc9919', 'Parapentista volando cerca de una montaña', 'Tomas Sobek'),
  palmas: u('photo-1532185922611-3410b1898a1c', 'Palma solitaria en un potrero verde bajo el cielo nublado', 'Christian Holzinger'),
} as const satisfies Record<string, Foto>;

export type FotoClave = keyof typeof FOTOS;

/** Foto de respaldo por categoría de experiencia (cuando el proveedor aún no sube fotos). */
export const FOTO_CATEGORIA: Record<string, Foto> = {
  'caminatas-y-tours': FOTOS.sendero,
  aventura: FOTOS.cascadaRoca,
  'cultura-y-gastronomia': FOTOS.canaAzucar,
  'fincas-y-turismo-rural': FOTOS.fincaPiscina,
  'naturaleza-y-aves': FOTOS.colibri,
};

export function esFotoRemota(url: string): boolean {
  return url.startsWith(UNSPLASH);
}
