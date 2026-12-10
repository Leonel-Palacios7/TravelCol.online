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
  /** Texto alternativo en inglés (interfaz en inglés). */
  altEn?: string;
  autor: string;
  /** Página de la foto en Unsplash, para los créditos. */
  pagina: string;
}

const UNSPLASH = 'https://images.unsplash.com/';

/** URL base de la foto; next/image añade ancho y calidad. */
export function fotoUrl(f: Foto, ancho = 1600): string {
  return `${UNSPLASH}${f.id}?auto=format&fit=crop&w=${ancho}&q=75`;
}

const u = (id: string, alt: string, autor: string, pagina = 'https://unsplash.com', altEn?: string): Foto => ({ id, alt, autor, pagina, altEn });

export const FOTOS = {
  heroe: u('photo-1532443603613-61fa154742cd', 'Montañas cubiertas de niebla con palmas altas en un valle verde', 'Fernanda Fierro', undefined, 'Mist-covered mountains with tall palms in a green valley'),
  atardecerMontanas: u('photo-1599651317690-b0283c307261', 'Árboles y montañas al atardecer', 'Niels van Altena', undefined, 'Trees and mountains at sunset'),
  cascada: u('photo-1511936606692-5e0d73f6b638', 'Cascada que cae entre la vegetación de un bosque', 'Nathan Ziemanski', undefined, 'Waterfall falling through forest vegetation'),
  cascadaRoca: u('photo-1523952578875-e6bb18b26645', 'Persona de pie sobre una roca frente a una cascada', 'Oliver Sjöström', undefined, 'Person standing on a rock in front of a waterfall'),
  cascadaTropical: u('photo-1669694841884-95d35a6bc287', 'Cascada en una zona tropical', 'tatonomusic', undefined, 'Waterfall in a tropical area'),
  canaAzucar: u('photo-1794391805265-6d2e7e7e4828', 'Persona cosechando caña de azúcar en un campo', 'proudlyswazi', undefined, 'Person harvesting sugarcane in a field'),
  cafe: u('photo-1781900589073-d3bbf312d713', 'Granos de café rojos y verdes en la rama', 'Diego Castañeda', undefined, 'Red and green coffee cherries on the branch'),
  fincaPiscina: u('photo-1684226910423-a4eb43a03257', 'Casa de campo con piscina rodeada de vegetación', 'Daniel Pelaez Duque', undefined, 'Country house with a pool surrounded by greenery'),
  colibri: u('photo-1635604133914-e68aa11e99a5', 'Colibrí suspendido en el aire junto a una flor naranja', 'Dulcey Lima', undefined, 'Hummingbird hovering next to an orange flower'),
  pueblo: u('photo-1780981730518-126593ec063f', 'Calle empinada de un pueblo con casas blancas y tejados rojos', 'Timothy Cohen', undefined, 'Steep town street with white houses and red roofs'),
  calleColonial: u('photo-1534943441045-1009d7cb0bb9', 'Calle angosta con casas coloniales y una torre de iglesia', 'Ricardo Gomez Angel', undefined, 'Narrow street with colonial houses and a church tower'),
  sendero: u('photo-1562593028-1fe2d15bde36', 'Caminante en un sendero entre árboles', 'Josh Hild', undefined, 'Hiker on a trail among trees'),
  parapente: u('photo-1471247511763-88a722fc9919', 'Parapentista volando cerca de una montaña', 'Tomas Sobek', undefined, 'Paraglider flying near a mountain'),
  cabalgata: u('photo-1632714392887-e10072d37709', 'Dos personas cruzan un río a caballo', 'Colin Lloyd', undefined, 'Two people crossing a river on horseback'),
  glamping: u('photo-1632367294096-4e77d53c4ae9', 'Carpa en un campo con montañas al fondo', 'Li Yang', undefined, 'Tent in a field with mountains in the background'),
  bicicleta: u('photo-1633707167682-9068729bc84c', 'Ciclista de montaña en un sendero entre el bosque', 'Axel Brunst', undefined, 'Mountain biker on a forest trail'),
  spa: u('photo-1600334089648-b0d9d3028eb2', 'Persona recibiendo un masaje con piedras calientes', 'engin akyurt', undefined, 'Person receiving a hot stone massage'),
  palmas: u('photo-1532185922611-3410b1898a1c', 'Palma solitaria en un potrero verde bajo el cielo nublado', 'Christian Holzinger', undefined, 'Lone palm in a green pasture under a cloudy sky'),
  // Comercio local (directorio de negocios)
  tiendaBarrio: u('photo-1659283506371-d5c45ab0f4c6', 'Estante de una tienda con verduras frescas', 'Firda Faradiba', undefined, 'Store shelf with fresh vegetables'),
  drogueria: u('photo-1631549916768-4119b2e5f926', 'Pastillas y medicamentos sobre una mesa', 'Roberto Sorin', undefined, 'Pills and medicines on a table'),
  hotel: u('photo-1611892440504-42a792e24d32', 'Habitación de hotel con cama de madera y vista a un jardín', 'visualsofdana', undefined, 'Hotel room with a wooden bed and a garden view'),
  licorera: u('photo-1582819509237-d5b75f20ff7a', 'Botellas de vidrio en un estante de madera', 'Edward Howell', undefined, 'Glass bottles on a wooden shelf'),
  panaderia: u('photo-1568254183919-78a4f43a2877', 'Panes recién horneados en una vitrina', 'Yeh Xintong', undefined, 'Freshly baked bread in a display case'),
  supermercado: u('photo-1545186182-9faaf78480b8', 'Personas comprando en la sección de frutas de un supermercado', 'Morgan Von Gunten', undefined, 'People shopping in the fruit section of a supermarket'),
  restaurante: u('photo-1414235077428-338989a2e8c0', 'Plato servido sobre una vajilla blanca', 'Jay Wennington', undefined, 'Dish served on white tableware'),
  cafeteria: u('photo-1509042239860-f550ce710b93', 'Taza de café con arte latte sobre una mesa', 'Nathan Dumlao', undefined, 'Cup of coffee with latte art on a table'),
  ferreteria: u('photo-1765744893064-dce3184289ef', 'Ferretería con estantes llenos de cajas y herramientas', 'Artem Korolev', undefined, 'Hardware store with shelves full of boxes and tools'),
  comercio: u('photo-1519520104014-df63821cb6f9', 'Productos variados en los estantes de un almacén', 'Jelleke Vanooteghem', undefined, 'Assorted products on store shelves'),
} as const satisfies Record<string, Foto>;

export type FotoClave = keyof typeof FOTOS;

/** Foto de respaldo por categoría de experiencia (cuando el proveedor aún no sube fotos). */
export const FOTO_CATEGORIA: Record<string, Foto> = {
  'caminatas-y-tours': FOTOS.sendero,
  aventura: FOTOS.cascadaRoca,
  'cultura-y-gastronomia': FOTOS.canaAzucar,
  'fincas-y-turismo-rural': FOTOS.fincaPiscina,
  'naturaleza-y-aves': FOTOS.colibri,
  'rios-y-balnearios': FOTOS.cascadaTropical,
  'cafe-y-agroturismo': FOTOS.cafe,
  cabalgatas: FOTOS.cabalgata,
  ciclismo: FOTOS.bicicleta,
  'camping-y-glamping': FOTOS.glamping,
  'bienestar-y-relax': FOTOS.spa,
  'vuelo-y-alturas': FOTOS.parapente,
  'talleres-y-artesanias': FOTOS.calleColonial,
  'planes-en-familia': FOTOS.fincaPiscina,
  'fotografia-y-paisaje': FOTOS.atardecerMontanas,
};

/** Foto de respaldo por categoría de negocio del directorio. */
export const FOTO_NEGOCIO: Record<string, Foto> = {
  'tiendas-de-barrio': FOTOS.tiendaBarrio,
  droguerias: FOTOS.drogueria,
  'hoteles-y-hospedajes': FOTOS.hotel,
  licoreras: FOTOS.licorera,
  panaderias: FOTOS.panaderia,
  supermercados: FOTOS.supermercado,
  restaurantes: FOTOS.restaurante,
  cafeterias: FOTOS.cafeteria,
  ferreterias: FOTOS.ferreteria,
  heladerias: FOTOS.cafeteria,
  'fruterias-y-jugos': FOTOS.tiendaBarrio,
  'artesanias-y-recuerdos': FOTOS.calleColonial,
  'bares-y-gastrobares': FOTOS.licorera,
  'otros-negocios': FOTOS.comercio,
};

export function fotoNegocio(categoria: string): Foto {
  return FOTO_NEGOCIO[categoria] ?? FOTOS.comercio;
}

export function esFotoRemota(url: string): boolean {
  return url.startsWith(UNSPLASH);
}
