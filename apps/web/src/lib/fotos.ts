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
  // Comercio local (directorio de negocios)
  tiendaBarrio: u('photo-1659283506371-d5c45ab0f4c6', 'Estante de una tienda con verduras frescas', 'Firda Faradiba'),
  drogueria: u('photo-1631549916768-4119b2e5f926', 'Pastillas y medicamentos sobre una mesa', 'Roberto Sorin'),
  hotel: u('photo-1611892440504-42a792e24d32', 'Habitación de hotel con cama de madera y vista a un jardín', 'visualsofdana'),
  licorera: u('photo-1582819509237-d5b75f20ff7a', 'Botellas de vidrio en un estante de madera', 'Edward Howell'),
  panaderia: u('photo-1568254183919-78a4f43a2877', 'Panes recién horneados en una vitrina', 'Yeh Xintong'),
  supermercado: u('photo-1545186182-9faaf78480b8', 'Personas comprando en la sección de frutas de un supermercado', 'Morgan Von Gunten'),
  restaurante: u('photo-1414235077428-338989a2e8c0', 'Plato servido sobre una vajilla blanca', 'Jay Wennington'),
  cafeteria: u('photo-1509042239860-f550ce710b93', 'Taza de café con arte latte sobre una mesa', 'Nathan Dumlao'),
  ferreteria: u('photo-1765744893064-dce3184289ef', 'Ferretería con estantes llenos de cajas y herramientas', 'Artem Korolev'),
  comercio: u('photo-1519520104014-df63821cb6f9', 'Productos variados en los estantes de un almacén', 'Jelleke Vanooteghem'),
} as const satisfies Record<string, Foto>;

export type FotoClave = keyof typeof FOTOS;

/** Foto de respaldo por categoría de experiencia (cuando el proveedor aún no sube fotos). */
export const FOTO_CATEGORIA: Record<string, Foto> = {
  'caminatas-y-tours': FOTOS.sendero,
  aventura: FOTOS.cascadaRoca,
  'cultura-y-gastronomia': FOTOS.canaAzucar,
  'fincas-y-turismo-rural': FOTOS.fincaPiscina,
  'naturaleza-y-aves': FOTOS.colibri,
  'cafe-y-panela': FOTOS.cafe,
  'rios-y-pozos': FOTOS.cascadaTropical,
  'parapente-y-vuelo': FOTOS.parapente,
  cicloturismo: FOTOS.heroe,
  'historia-y-patrimonio': FOTOS.calleColonial,
  'bienestar-y-relajacion': FOTOS.palmas,
  'talleres-y-artesanias': FOTOS.pueblo,
  'noches-de-estrellas': FOTOS.atardecerMontanas,
  'planes-en-familia': FOTOS.fincaPiscina,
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
  'otros-negocios': FOTOS.comercio,
};

/** Galería por categoría de negocio: fotos de lo que ofrece cada tipo de comercio. */
export const GALERIA_NEGOCIO: Record<string, Foto[]> = {
  'hoteles-y-hospedajes': [
    FOTOS.hotel,
    u('photo-1549294413-26f195200c16', 'Tumbonas de madera junto a una piscina rodeada de palmeras', 'Christian Lambert'),
    u('photo-1582719478250-c89cae4dc85b', 'Cama doble con ropa blanca y somier de madera', 'Sasha Kaunas'),
    u('photo-1660557989725-f511e9fa6267', 'Sala de estar con sofá y mesa de café', 'Dylan Calluy'),
    u('photo-1696735648220-498fc4ee1655', 'Piscina grande rodeada de palmeras', 'Jonathan Ikemura'),
    u('photo-1512918728675-ed5a9ecdebfd', 'Cama de madera con funda blanca junto a una mesa de noche', 'Frames For Your Heart'),
  ],
  restaurantes: [
    FOTOS.restaurante,
    u('photo-1676081986290-ac79c2968c3f', 'Mesa con muchos platos de comida casera', 'Israel Caballero'),
    u('photo-1610963490387-0c08126eacf8', 'Mesas y sillas de madera de un restaurante', 'rakabtw_'),
    u('photo-1723693407562-bb4fcae76797', 'Plato de comida servido sobre una mesa de madera', 'WILLIAN REIS'),
  ],
  cafeterias: [
    FOTOS.cafeteria,
    u('photo-1542372147193-a7aca54189cd', 'Croissant y café con leche sobre la mesa de un café', 'Rizky Subagja'),
    u('photo-1447933601403-0c6688de566e', 'Granos de café tostado', 'Mike Kenneally'),
    u('photo-1770991954295-b1127cee8b01', 'Cafetería con plantas y una máquina de espresso', 'Haberdoedas'),
  ],
  panaderias: [
    FOTOS.panaderia,
    u('photo-1608198093002-ad4e005484ec', 'Pan integral en una canasta de mimbre', 'mohamed hassouna'),
    u('photo-1559811814-e2c57b5e69df', 'Pan horneado en rebanadas junto a un cuchillo', 'Victoria Shes'),
    u('photo-1567042661848-7161ce446f85', 'Persona sosteniendo un pan recién horneado', 'Mae Mu'),
  ],
  droguerias: [
    FOTOS.drogueria,
    u('photo-1607619056574-7b8d3ee536b2', 'Medicamentos de varios colores', 'Myriam Zilles'),
    u('photo-1757800945999-ed0fa905d0f5', 'Productos de cuidado personal en los estantes de una tienda', 'Zoshua Colah'),
  ],
  'tiendas-de-barrio': [
    FOTOS.tiendaBarrio,
    u('photo-1607349913338-fca6f7fc42d0', 'Frutas variadas en un estante de madera', 'Raul Gonzalez Escobar'),
    u('photo-1583258292688-d0213dc5a3a8', 'Naranjas, manzanas, limones y limas frescas', 'Gemma C'),
    u('photo-1568724001336-2101ca2a0d8b', 'Pimentones y fríjoles a granel', 'Rithika Gopal'),
  ],
  supermercados: [
    FOTOS.supermercado,
    u('photo-1604719312566-8912e9227c6a', 'Pasillo de supermercado con estanterías surtidas', 'Franki Chamaki'),
    u('photo-1765850909380-2bdfc1c33422', 'Estanterías llenas de víveres en una tienda', 'Valeriano Escobar'),
    u('photo-1601599561213-832382fd07ba', 'Neveras de vidrio con lácteos en un supermercado', 'Eduardo Soares'),
  ],
  licoreras: [
    FOTOS.licorera,
    u('photo-1577695464142-e3a24f4e88f2', 'Surtido de licores, vinos y whisky en exhibición', 'Paolo Bendandi'),
    u('photo-1557149559-d74af2d38a1a', 'Botellas de licor en un estante', 'CHUTTERSNAP'),
    u('photo-1533922922960-9fceb9ef4733', 'Botelleros de madera', 'Kyle Wagner'),
  ],
  ferreterias: [
    FOTOS.ferreteria,
    u('photo-1759200165738-6366977a73c6', 'Pared con herramientas y artículos de ferretería', 'Darien Attridge'),
    u('photo-1510016290251-68aaad49723e', 'Latas de pintura de colores', 'Bente Whyatt'),
    u('photo-1542238060-646c7ed65622', 'Baldes de pintura de varias marcas', 'Jacob Campbell'),
  ],
};

/** Fotos de habitaciones para los tipos de habitación de hoteles y hospedajes. */
export const FOTOS_HABITACION: Foto[] = [
  u('photo-1582719478250-c89cae4dc85b', 'Habitación con cama doble y somier de madera', 'Sasha Kaunas'),
  u('photo-1737517302831-e7b8a8eaa97c', 'Habitación de hotel con dos camas y un espejo grande', 'ikhbale'),
  u('photo-1631049552057-403cdb8f0658', 'Cama con ropa blanca en una habitación iluminada', 'Point3D Commercial Imaging Ltd.'),
  u('photo-1549638441-b787d2e11f14', 'Cama blanca junto a una ventana', 'Andrew Neel'),
  u('photo-1566665797739-1674de7a421a', 'Dormitorio moderno con cabecero tapizado', 'mark champs'),
  u('photo-1711059985570-4c32ed12a12c', 'Cama con sábanas blancas y almohadas', 'Lisha Riabinina'),
];

/** Número estable a partir de un texto: el mismo negocio siempre muestra la misma foto. */
function semilla(texto: string): number {
  let h = 0;
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) >>> 0;
  return h;
}

/** Galería de un negocio: fotos de su categoría, empezando por una distinta para cada negocio. */
export function galeriaNegocio(categoria: string, slug?: string): Foto[] {
  const base = GALERIA_NEGOCIO[categoria] ?? [FOTO_NEGOCIO[categoria] ?? FOTOS.comercio];
  if (!slug) return base;
  const k = semilla(slug) % base.length;
  return [...base.slice(k), ...base.slice(0, k)];
}

/** Foto principal de un negocio. Con `slug`, negocios de la misma categoría no repiten foto. */
export function fotoNegocio(categoria: string, slug?: string): Foto {
  return galeriaNegocio(categoria, slug)[0]!;
}

/** Foto de un tipo de habitación (estable por habitación). */
export function fotoHabitacion(clave: string): Foto {
  return FOTOS_HABITACION[semilla(clave) % FOTOS_HABITACION.length]!;
}

export function esFotoRemota(url: string): boolean {
  return url.startsWith(UNSPLASH);
}

/** Todas las fotos del sitio, sin repetir, para la página de créditos. */
export function todasLasFotos(): Foto[] {
  const vistas = new Map<string, Foto>();
  for (const f of [...Object.values(FOTOS), ...Object.values(GALERIA_NEGOCIO).flat(), ...FOTOS_HABITACION]) {
    if (!vistas.has(f.id)) vistas.set(f.id, f);
  }
  return [...vistas.values()];
}

/**
 * Galería ampliada de un negocio (hasta 10 fotos, sin repetir): las de su categoría, las de
 * habitaciones si es hospedaje y las del municipio para dar contexto del lugar.
 */
export function galeriaAmpliadaNegocio(categoria: string, slug: string, fotosMunicipio: Foto[] = []): Foto[] {
  const extra = categoria === 'hoteles-y-hospedajes' ? FOTOS_HABITACION : [];
  const vistas = new Map<string, Foto>();
  for (const f of [...galeriaNegocio(categoria, slug), ...extra, ...fotosMunicipio]) if (!vistas.has(f.id)) vistas.set(f.id, f);
  return [...vistas.values()].slice(0, 10);
}
