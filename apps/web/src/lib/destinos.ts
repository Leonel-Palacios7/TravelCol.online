import { FOTOS, type Foto } from './fotos';

/**
 * Contenido editorial de cada destino (fotos, distancia, imperdibles). Los datos básicos
 * (nombre, resumen, descripción) vienen de la API; esto los complementa para la web.
 * Fuentes de los datos turísticos: Semana (Sasaima, 2026) y Blu Radio (La Vega, 2026).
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
    desdeBogota: 'a unos 90 km de Bogotá (2 h a 2 h 30 min)',
    clima: 'Cálido',
    imperdibles: ['Salto de los Micos y quebradas', 'Trapiches paneleros', 'Fincas con piscina', 'Historia del Camino Real'],
  },
  sasaima: {
    fotos: [FOTOS.atardecerMontanas, FOTOS.cafe, FOTOS.palmas],
    desdeBogota: 'a unos 80 km de Bogotá (unas 2 h)',
    clima: 'Templado',
    imperdibles: ['Monolito panche de El Mojón', 'Mirador del Alto de la Cruz', 'Laguna de los Lugo', 'Fincas de café y frutales'],
  },
  'la-vega': {
    fotos: [FOTOS.cascadaTropical, FOTOS.sendero, FOTOS.fincaPiscina],
    desdeBogota: 'a unos 55 km de Bogotá (1 h 30 min)',
    clima: 'Cálido',
    imperdibles: ['Laguna El Tabacal', 'Cascadas del Chupal', 'Canopy, rafting y rappel', 'Mercado campesino'],
  },
};

export const destinoEditorial = (slug: string): DestinoEditorial =>
  DESTINOS[slug] ?? { fotos: [FOTOS.heroe, FOTOS.sendero, FOTOS.pueblo], desdeBogota: '', clima: '', imperdibles: [] };
