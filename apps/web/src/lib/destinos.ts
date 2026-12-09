import { FOTOS, type Foto } from './fotos';

/**
 * Contenido editorial de cada destino (fotos, distancia, imperdibles). Los datos básicos
 * (nombre, resumen, descripción) vienen de la API; esto los complementa para la web.
 * Fuentes de los datos turísticos: Semana, Blu Radio, El Espectador y Diario del Sur (2024-2026).
 * Horarios, tarifas y accesos cambian: la página invita a confirmarlos con cada alcaldía.
 */
export interface DestinoEditorial {
  fotos: [Foto, Foto, Foto];
  desdeBogota: string;
  clima: string;
  imperdibles: string[];
  /** Sitios turísticos del municipio, con una línea de qué esperar. */
  sitios: SitioTuristico[];
  /** Parque principal (aprox.), para datos estructurados. */
  geo?: { lat: number; lng: number };
}

export interface SitioTuristico {
  nombre: string;
  tipo: 'Naturaleza' | 'Agua' | 'Aventura' | 'Cultura' | 'Mirador' | 'Gastronomía' | 'Religioso';
  detalle: string;
  /**
   * Punto en el mapa (datos de OpenStreetMap). `aprox: true` cuando es la zona o el centro del
   * pueblo y no el sitio exacto. Sin `punto`, el sitio no se ubica en el mapa.
   */
  punto?: { lat: number; lng: number; aprox?: boolean };
}

/** Tiempo aproximado en carro desde Bogotá. */
export const NOTA_TIEMPO = 'Tiempo aproximado en carro desde Bogotá.';

export const DESTINOS: Record<string, DestinoEditorial> = {
  villeta: {
    fotos: [FOTOS.cascada, FOTOS.canaAzucar, FOTOS.pueblo],
    desdeBogota: 'a unos 88 km de Bogotá (2 h)',
    clima: 'Cálido',
    imperdibles: ['Salto de los Micos y quebradas', 'Trapiches paneleros', 'Fincas con piscina', 'Historia del Camino Real'],
    sitios: [
      { nombre: 'Salto de los Micos', tipo: 'Agua', detalle: 'Cadena de cascadas sobre la quebrada Cune, con sendero entre vegetación desde el pueblo. Mejor con guía local.', punto: { lat: 5.01737, lng: -74.4801, aprox: true } },
      { nombre: 'La Bocatoma y el Bagazal', tipo: 'Agua', detalle: 'Pozos naturales del río Villeta para refrescarse en días de calor; en el Bagazal hay torrentismo y saltos a pozos.', punto: { lat: 4.98278, lng: -74.48639, aprox: true } },
      { nombre: 'Trapiches paneleros', tipo: 'Gastronomía', detalle: 'Villeta es la «ciudad dulce»: visita una molienda y prueba la panela recién hecha y el melao.' },
      { nombre: 'Parque principal e iglesia', tipo: 'Cultura', detalle: 'Centro del pueblo, con su templo, comercio, heladerías y ambiente de tierra caliente.', punto: { lat: 5.01129, lng: -74.47018 } },
      { nombre: 'Camino Real a Honda', tipo: 'Cultura', detalle: 'Tramos del antiguo camino colonial que unía Santa Fe con el río Magdalena, hoy rutas de caminata.', punto: { lat: 5.00728, lng: -74.52062, aprox: true } },
      { nombre: 'Mariposario y reservas de la zona', tipo: 'Naturaleza', detalle: 'Mariposas, aves y plantas del bosque seco y húmedo de la región.' },
      { nombre: 'Fincas y hoteles con piscina', tipo: 'Naturaleza', detalle: 'El plan clásico de fin de semana: piscina, sancocho y hamaca a dos horas de Bogotá.' },
    ],
    geo: { lat: 5.0136, lng: -74.4718 },
  },
  sasaima: {
    fotos: [FOTOS.atardecerMontanas, FOTOS.cafe, FOTOS.palmas],
    desdeBogota: 'a unos 70 km de Bogotá (1 h 30 min)',
    clima: 'Templado',
    imperdibles: ['Monolito panche de El Mojón', 'Mirador del Alto de la Cruz', 'Laguna de los Lugo', 'Fincas de café y frutales'],
    sitios: [
      { nombre: 'Río Guane', tipo: 'Agua', detalle: 'Considerado uno de los ríos más bonitos de Cundinamarca, entre montañas y caseríos. Ve con guía local.', punto: { lat: 4.95123, lng: -74.41833, aprox: true } },
      { nombre: 'Peña de Sasaima', tipo: 'Mirador', detalle: 'Vista panorámica de buena parte de las veredas del municipio.' },
      { nombre: 'Monolito panche de El Mojón', tipo: 'Cultura', detalle: 'Piedra con huellas del pueblo panche, habitante original de la región.' },
      { nombre: 'Mirador del Alto de la Cruz', tipo: 'Mirador', detalle: 'Caminata corta con atardeceres sobre el valle.' },
      { nombre: 'Laguna de los Lugo', tipo: 'Naturaleza', detalle: 'Espejo de agua rodeado de bosque, ideal para caminar y observar aves.' },
      { nombre: 'Parroquia de San Nicolás de Tolentino', tipo: 'Religioso', detalle: 'Templo del parque principal, punto de encuentro del pueblo.', punto: { lat: 4.965, lng: -74.4347, aprox: true } },
      { nombre: 'Fincas cafeteras y caminos veredales', tipo: 'Gastronomía', detalle: 'Recorridos de café y frutales, y rutas de bicicleta por vías rurales.' },
    ],
    geo: { lat: 4.965, lng: -74.4347 },
  },
  'la-vega': {
    fotos: [FOTOS.cascadaTropical, FOTOS.sendero, FOTOS.fincaPiscina],
    desdeBogota: 'a unos 54 km de Bogotá (1 h)',
    clima: 'Cálido',
    imperdibles: ['Laguna El Tabacal', 'Cascadas del Chupal', 'Canopy, rafting y rappel', 'Mercado campesino'],
    sitios: [
      { nombre: 'Laguna El Tabacal', tipo: 'Naturaleza', detalle: 'A unos 7 km del casco urbano: senderos ecológicos, isla flotante y la leyenda del pato dorado.', punto: { lat: 5.02937, lng: -74.32758 } },
      { nombre: 'Cerro del Butulú', tipo: 'Mirador', detalle: 'El punto más alto del municipio; en días despejados se alcanza a ver el Nevado del Ruiz.' },
      { nombre: 'Cascada La Escondida', tipo: 'Agua', detalle: 'Caída de agua entre bosque, a la que se llega caminando.' },
      { nombre: 'Cascadas del Chupal', tipo: 'Agua', detalle: 'Pozos y cascadas para un día de agua y sendero.', punto: { lat: 5.04503, lng: -74.31005 } },
      { nombre: 'Deportes de aventura', tipo: 'Aventura', detalle: 'Canopy, rappel, torrentismo y parapente con operadores de la zona.' },
      { nombre: 'Mercado campesino', tipo: 'Gastronomía', detalle: 'Productos frescos de las veredas: frutas, quesos, amasijos y panela.' },
      { nombre: 'Parque principal', tipo: 'Cultura', detalle: 'Plaza con iglesia, cafés y la vida del pueblo, a una hora de Bogotá.', punto: { lat: 4.9973, lng: -74.3393, aprox: true } },
    ],
    geo: { lat: 4.9973, lng: -74.3393 },
  },
};

export const destinoEditorial = (slug: string): DestinoEditorial =>
  DESTINOS[slug] ?? { fotos: [FOTOS.heroe, FOTOS.sendero, FOTOS.pueblo], desdeBogota: '', clima: '', imperdibles: [], sitios: [] };
