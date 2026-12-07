/**
 * Fotografías del sitio, alojadas en /public/fotos (mismo origen: no cambia la CSP ni expone a
 * los visitantes a terceros). Todas provienen de bancos con licencia de uso gratuito:
 * - Unsplash License: https://unsplash.com/license
 * - Pexels License: https://www.pexels.com/license/
 * Aunque la atribución no es obligatoria, la damos en /creditos por respeto a cada autor.
 */
export interface Foto {
  src: string;
  alt: string;
  autor: string;
  fuente: 'Unsplash' | 'Pexels';
  url: string;
}

const u = (id: string) => `https://unsplash.com/es/fotos/${id}`;
const p = (id: string) => `https://www.pexels.com/es-es/foto/${id}/`;

export const FOTOS = {
  heroe: { src: '/fotos/hero.jpg', alt: 'Ladera verde con palmas de cera entre la niebla de los Andes', autor: 'David Restrepo', fuente: 'Unsplash', url: u('omJtNsCi5gk') },
  montana: { src: '/fotos/montana.jpg', alt: 'Montañas verdes cubiertas de bosque andino', autor: 'Jan Kronies', fuente: 'Unsplash', url: u('kxuXtPeV01Y') },
  cascada: { src: '/fotos/cascada.jpg', alt: 'Cascada que cae entre un bosque tropical frondoso', autor: 'Nicole Arango Lang', fuente: 'Unsplash', url: u('LMh5IiNjqic') },
  cascadaPuente: { src: '/fotos/cascada-puente.jpg', alt: 'Caminante cruzando un puente colgante frente a una cascada', autor: 'Julian', fuente: 'Unsplash', url: u('wbSKwWhoa5w') },
  finca: { src: '/fotos/finca.jpg', alt: 'Casa de finca tradicional con corredores y piscina rodeada de jardín', autor: 'Daniel Pelaez Duque', fuente: 'Unsplash', url: u('3yGaXBhNUVE') },
  cafeGrano: { src: '/fotos/cafe-grano.jpg', alt: 'Granos de café maduros en la rama', autor: 'Diego Castañeda', fuente: 'Unsplash', url: u('JwGwq7dXzAo') },
  pueblo: { src: '/fotos/candelaria.jpg', alt: 'Fachada colonial de colores cálidos con balcón y ventanas de madera', autor: 'Maria Pinto', fuente: 'Pexels', url: p('ventanas-clasico-turismo-urbano-14643376') },
  aves: { src: '/fotos/aves.jpg', alt: 'Ave tropical de plumaje amarillo y verde posada en una rama', autor: 'Hugo Herrera', fuente: 'Unsplash', url: u('VzLKQiqWuNk') },
  parapente: { src: '/fotos/parapente.jpg', alt: 'Parapente volando sobre montañas', autor: 'Ikshit Chaudhari', fuente: 'Unsplash', url: u('xg2R3X6L13U') },
  trapiche: { src: '/fotos/trapiche.jpg', alt: 'Trapiche tradicional moliendo caña de azúcar bajo un techo de teja', autor: 'Jefferson Lucena', fuente: 'Pexels', url: p('prensa-de-cana-de-azucar-tradicional-en-interior-rustico-29748166') },
  senderismo: { src: '/fotos/senderismo.jpg', alt: 'Grupo de viajeros contemplando las montañas desde un mirador', autor: 'Eddy Billard', fuente: 'Unsplash', url: u('JOoOPt8tTPY') },
  hamaca: { src: '/fotos/hamaca.jpg', alt: 'Hamaca entre palmeras al atardecer', autor: 'Urip Dunker', fuente: 'Unsplash', url: u('cTfcPsRQv4Q') },
  hotel: { src: '/fotos/hotel.jpg', alt: 'Habitación de hotel luminosa con cama tendida', autor: 'Point3D Commercial Imaging Ltd.', fuente: 'Unsplash', url: u('5BV56SdvLmo') },
  piscina: { src: '/fotos/piscina.jpg', alt: 'Piscina con tumbonas y sombrillas en un hospedaje', autor: 'Antonio Araujo', fuente: 'Unsplash', url: u('67DQVOLWN3c') },
  tienda: { src: '/fotos/tienda-barrio.jpg', alt: 'Cliente entrando a una tienda de barrio con productos colgados en la ventana', autor: 'Mehmet Turgut Kirkgoz', fuente: 'Pexels', url: p('fachada-de-tienda-de-comestibles-19330835') },
  minimercado: { src: '/fotos/minimercado.jpg', alt: 'Pasillo de un minimercado con estanterías surtidas', autor: 'Bruno BD', fuente: 'Unsplash', url: u('fppCubnmppg') },
  drogueria: { src: '/fotos/drogueria.jpg', alt: 'Farmaceuta atendiendo a una clienta en el mostrador de una droguería', autor: 'cottonbro studio', fuente: 'Pexels', url: p('hombre-mujer-medicina-botella-8657359') },
  licorera: { src: '/fotos/licorera.jpg', alt: 'Estantería de vinos y licores en una tienda', autor: 'Paolo Bendandi', fuente: 'Unsplash', url: u('2kLHSCnMQZ8') },
  panaderia: { src: '/fotos/panaderia.jpg', alt: 'Panadero preparando pan en una panadería tradicional', autor: 'Isaac Garcia', fuente: 'Pexels', url: p('pan-comida-hombre-trabajando-15298890') },
  supermercado: { src: '/fotos/supermercado.jpg', alt: 'Pasillo de supermercado con productos ordenados', autor: 'Franki Chamaki', fuente: 'Unsplash', url: u('ivfp_yxZuYQ') },
  cafeteria: { src: '/fotos/cafeteria.jpg', alt: 'Dos baristas sonriendo detrás del mostrador de una cafetería', autor: 'Vincent Leyva', fuente: 'Unsplash', url: u('fdUwaeewqt8') },
  ferreteria: { src: '/fotos/ferreteria.jpg', alt: 'Ferretería con estanterías llenas de herramientas y cajas', autor: 'Artem Korolev', fuente: 'Unsplash', url: u('UHXBNCK7Hu4') },
  emprendedora: { src: '/fotos/emprendedora.jpg', alt: 'Emprendedora atendiendo su negocio', autor: 'Ellicia', fuente: 'Unsplash', url: u('24HcJhf0u6M') },
} satisfies Record<string, Foto>;

export type FotoClave = keyof typeof FOTOS;

/** Foto representativa de cada categoría de experiencia (slugs de la API). */
export const FOTO_CATEGORIA: Record<string, Foto> = {
  'caminatas-y-tours': FOTOS.cascada,
  aventura: FOTOS.parapente,
  'cultura-y-gastronomia': FOTOS.trapiche,
  'fincas-y-turismo-rural': FOTOS.finca,
  'naturaleza-y-aves': FOTOS.aves,
};

/** Foto representativa de cada categoría del directorio de negocios. */
export const FOTO_NEGOCIO: Record<string, Foto> = {
  'tiendas-de-barrio': FOTOS.tienda,
  droguerias: FOTOS.drogueria,
  'hoteles-y-hospedajes': FOTOS.piscina,
  licoreras: FOTOS.licorera,
  panaderias: FOTOS.panaderia,
  supermercados: FOTOS.supermercado,
  restaurantes: FOTOS.hamaca,
  cafeterias: FOTOS.cafeteria,
  ferreterias: FOTOS.ferreteria,
  'otros-negocios': FOTOS.minimercado,
};

export const fotoCategoria = (slug: string): Foto => FOTO_CATEGORIA[slug] ?? FOTOS.montana;
export const fotoNegocio = (slug: string): Foto => FOTO_NEGOCIO[slug] ?? FOTOS.emprendedora;
