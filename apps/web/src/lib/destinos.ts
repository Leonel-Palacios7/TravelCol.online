import { FOTOS, type Foto } from './fotos';

/**
 * Contenido editorial de cada destino (fotos, distancia, imperdibles). Los datos básicos
 * (nombre, resumen, descripción) vienen de la API; esto los complementa para la web.
 * Fuentes de los datos turísticos: Semana (Sasaima, 2026) y Blu Radio (La Vega, 2026).
 *
 * Tiempos en carro desde Bogotá (salida por la calle 80) con tráfico normal; en puentes festivos
 * pueden duplicarse. Orden real por distancia: La Vega (~54 km) → Sasaima (~70 km) → Villeta (~88 km).
 */
export interface DestinoEditorial {
  fotos: [Foto, Foto, Foto];
  desdeBogota: string;
  clima: string;
  imperdibles: string[];
}

export const DESTINOS: Record<string, DestinoEditorial> = {
  villeta: {
    fotos: [FOTOS.cascada, FOTOS.canaAzucar, FOTOS.pueblo],
    desdeBogota: 'a 2 h–2 h 30 min de Bogotá (88 km)',
    clima: 'Cálido',
    imperdibles: ['Salto de los Micos y quebradas', 'Trapiches paneleros', 'Fincas con piscina', 'Historia del Camino Real'],
  },
  sasaima: {
    fotos: [FOTOS.atardecerMontanas, FOTOS.cafe, FOTOS.palmas],
    desdeBogota: 'a 1 h 45 min–2 h de Bogotá (70 km)',
    clima: 'Templado',
    imperdibles: ['Monolito panche de El Mojón', 'Mirador del Alto de la Cruz', 'Laguna de los Lugo', 'Fincas de café y frutales'],
  },
  'la-vega': {
    fotos: [FOTOS.cascadaTropical, FOTOS.sendero, FOTOS.fincaPiscina],
    desdeBogota: 'a 1 h 15–1 h 30 min de Bogotá (54 km)',
    clima: 'Cálido',
    imperdibles: ['Laguna El Tabacal', 'Cascadas del Chupal', 'Canopy, rafting y rappel', 'Mercado campesino'],
  },
};

export const destinoEditorial = (slug: string): DestinoEditorial =>
  DESTINOS[slug] ?? { fotos: [FOTOS.heroe, FOTOS.sendero, FOTOS.pueblo], desdeBogota: '', clima: '', imperdibles: [] };
