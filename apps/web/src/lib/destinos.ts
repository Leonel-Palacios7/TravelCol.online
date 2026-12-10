import { FOTOS, type Foto } from './fotos';

/**
 * Contenido editorial de cada destino (fotos, distancia, imperdibles). Los datos básicos
 * (nombre, resumen, descripción) vienen de la API; esto los complementa para la web.
 * Fuentes de los datos turísticos: Semana (Villeta 2024, Sasaima 2026, La Vega 2025), Blu Radio
 * (Villeta) y la guía de Komoot de Sasaima. Revisar con la alcaldía de cada municipio antes de imprimir.
 */
export type TipoSitio = 'naturaleza' | 'agua' | 'historia' | 'aventura' | 'cultura' | 'mirador';

export interface SitioTuristico {
  nombre: string;
  tipo: TipoSitio;
  descripcion: string;
  /** Dato práctico corto (distancia, cómo llegar, recomendación). */
  dato?: string;
  /**
   * Punto en el mapa (WGS84). Solo se pone cuando hay una fuente pública; si falta, el sitio se lista
   * en el mapa como "sin punto exacto". Sirven para orientarse, no como GPS. `zona: true` cuando el
   * punto es la zona del sitio y no la entrada exacta (se dibuja con un círculo punteado).
   */
  punto?: { lat: number; lng: number; fuente: string; zona?: boolean };
}

export interface DestinoEditorial {
  /** Centro del casco urbano, para encuadrar el mapa cuando hay pocos puntos. */
  centro?: { lat: number; lng: number };
  fotos: [Foto, Foto, Foto];
  desdeBogota: string;
  clima: string;
  imperdibles: string[];
  sitios: SitioTuristico[];
}

export const TIPOS_SITIO: Record<TipoSitio, string> = {
  naturaleza: 'Naturaleza', agua: 'Ríos y cascadas', historia: 'Historia', aventura: 'Aventura', cultura: 'Cultura', mirador: 'Mirador',
};

export const DESTINOS: Record<string, DestinoEditorial> = {
  villeta: {
    centro: { lat: 5.0083, lng: -74.4737 },
    fotos: [FOTOS.cascada, FOTOS.canaAzucar, FOTOS.pueblo],
    desdeBogota: 'a 2 h de Bogotá',
    clima: 'Cálido',
    imperdibles: ['Salto de los Micos y quebradas', 'Trapiches paneleros', 'Fincas con piscina', 'Historia del Camino Real'],
    sitios: [
      { nombre: 'Salto de los Micos', tipo: 'agua', descripcion: 'Zona de montaña con siete cascadas entre vegetación espesa; la mayor ronda los 70 metros de caída.', dato: 'A unos 15 minutos del centro. Los guías salen del parque principal.', punto: { lat: 5.01737, lng: -74.4801, fuente: 'OpenStreetMap', zona: true } },
      { nombre: 'La Bocatoma', tipo: 'agua', descripcion: 'Pozo natural del río Villeta, clásico para el paseo de olla y para refrescarse en los días de calor.', dato: 'En la vía a Bagazal; 10 minutos a pie por la carrilera.', punto: { lat: 4.98278, lng: -74.48639, fuente: 'OpenStreetMap (sector Bagazal)', zona: true } },
      { nombre: 'Paseo Real', tipo: 'naturaleza', descripcion: 'Ruta que cruza un puente antiguo y sigue la carrilera hasta una cascada con piscina natural para bañarse y almorzar.', dato: 'Unas 3 horas a pie o 20 minutos en el carrito de la carrilera.' },
      { nombre: 'Haciendas paneleras', tipo: 'cultura', descripcion: 'Trapiches donde ves cómo la caña se convierte en panela y pruebas sus variedades. Villeta es la "Ciudad Dulce".' },
      { nombre: 'Parque principal e iglesia San Miguel Arcángel', tipo: 'historia', descripcion: 'Corazón del pueblo, con la iglesia, la alcaldía, árboles de sombra y la vida de la plaza.', punto: { lat: 5.01129, lng: -74.47018, fuente: 'OpenStreetMap' } },
      { nombre: 'Camino Real y antigua estación del tren', tipo: 'historia', descripcion: 'Huellas del camino colonial hacia el río Magdalena y del ferrocarril que marcó la historia del municipio.', punto: { lat: 5.00728, lng: -74.52062, fuente: 'OpenStreetMap', zona: true } },
    ],
  },
  sasaima: {
    centro: { lat: 4.9650, lng: -74.4347 },
    fotos: [FOTOS.atardecerMontanas, FOTOS.cafe, FOTOS.palmas],
    desdeBogota: 'a 1 h 30 min de Bogotá',
    clima: 'Templado',
    imperdibles: ['Monolito panche de El Mojón', 'Mirador del Alto de la Cruz', 'Laguna de los Lugo', 'Fincas de café y frutales'],
    sitios: [
      { nombre: 'Monolito panche de El Mojón', tipo: 'historia', descripcion: 'Uno de los conjuntos de petroglifos más grandes del país, con más de 400 figuras talladas por el pueblo panche.', dato: 'Vereda El Mojón, finca Taray, junto a la vía principal.' },
      { nombre: 'Laguna de los Lugo (o del Mesón)', tipo: 'agua', descripcion: 'Laguna de una hectárea cerca del casco urbano, para remar en canoa y pescar.' },
      { nombre: 'Alto de la Cruz', tipo: 'mirador', descripcion: 'Cerro coronado por una cruz con vista panorámica del pueblo y sus veredas.' },
      { nombre: 'Cascada San Luis', tipo: 'agua', descripcion: 'Caída de unos 30 metros con un pozo de agua tibia y clara en la base.' },
      { nombre: 'Sendero Panche', tipo: 'aventura', descripcion: 'Ecosendero exigente que combina túneles, miradores y cascadas con la historia indígena de la zona.' },
      { nombre: 'Bosques El Bambusal y El Guadual', tipo: 'naturaleza', descripcion: 'Bosques densos de bambú y guadua, frescos y fotogénicos, ideales para caminar despacio.' },
      { nombre: 'Caverna del Indio', tipo: 'historia', descripcion: 'Cueva rodeada de leyendas locales; se cuenta que los indígenas enterraban allí a sus ancestros.' },
      { nombre: 'Parque principal y su ceiba', tipo: 'cultura', descripcion: 'Plaza con esculturas que homenajean al campo, una ceiba centenaria y la iglesia de 1946.', punto: { lat: 4.965, lng: -74.4347, fuente: 'Wikipedia (cabecera de Sasaima)', zona: true } },
      { nombre: 'Alto del Vino', tipo: 'aventura', descripcion: 'Ascenso de unos 4 km, clásico de los ciclistas que entrenan desde Bogotá.' },
    ],
  },
  'la-vega': {
    centro: { lat: 4.9976, lng: -74.3398 },
    fotos: [FOTOS.cascadaTropical, FOTOS.sendero, FOTOS.fincaPiscina],
    desdeBogota: 'a 1 h de Bogotá',
    clima: 'Cálido',
    imperdibles: ['Laguna El Tabacal', 'Cascadas del Chupal', 'Canopy, rafting y rappel', 'Mercado campesino'],
    sitios: [
      { nombre: 'Laguna El Tabacal', tipo: 'agua', descripcion: 'Laguna rodeada de bosque, con senderos y aire fresco; la postal más conocida de La Vega.', punto: { lat: 5.02937, lng: -74.32758, fuente: 'OpenStreetMap' } },
      { nombre: 'Salto del Tabacal', tipo: 'agua', descripcion: 'Cascada que la Gobernación destaca como entorno ideal para el ecoturismo y la recreación al aire libre.' },
      { nombre: 'Cerro del Butulú', tipo: 'mirador', descripcion: 'El punto más alto del municipio. La subida es exigente y, en días despejados, se ve el Nevado del Ruiz.', dato: 'Sal temprano, con agua y buen calzado.' },
      { nombre: 'Cascadas del Chupal', tipo: 'agua', descripcion: 'Caídas de agua entre la vegetación, perfectas para una caminata con baño de río.', punto: { lat: 5.04503, lng: -74.31005, fuente: 'OpenStreetMap' } },
      { nombre: 'Parque natural La Vega', tipo: 'naturaleza', descripcion: 'Parque de conservación y educación ambiental para caminar, avistar aves y acampar.' },
      { nombre: 'Reserva natural Paraíso Andino', tipo: 'naturaleza', descripcion: 'Reserva de vegetación espesa que protege la flora y la fauna de la región.' },
      { nombre: 'Iglesia de San Juan Bautista', tipo: 'historia', descripcion: 'Templo del siglo XVIII, valorado por su historia y su arquitectura.', punto: { lat: 4.997627, lng: -74.339806, fuente: 'komoot (casco urbano de La Vega)' } },
      { nombre: 'Canopy, rafting y rappel', tipo: 'aventura', descripcion: 'Operadores locales ofrecen deportes de aventura en los ríos y cañones cercanos. Pide siempre su RNT.' },
    ],
  },
};

export const destinoEditorial = (slug: string): DestinoEditorial =>
  DESTINOS[slug] ?? { fotos: [FOTOS.heroe, FOTOS.sendero, FOTOS.pueblo], desdeBogota: '', clima: '', imperdibles: [], sitios: [] };

/** Municipios vecinos (piloto Gualivá), del más cercano al más lejano por carretera. */
const CERCANOS: Record<string, string[]> = {
  villeta: ['sasaima', 'la-vega'],
  sasaima: ['villeta', 'la-vega'],
  'la-vega': ['sasaima', 'villeta'],
};
export const municipiosCercanos = (slug: string): string[] => CERCANOS[slug] ?? [];
