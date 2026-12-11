import type { SitioTuristico } from './destinos';

const escaparXml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/**
 * Archivo GPX 1.1 con los sitios turísticos que tienen punto con fuente pública, como waypoints.
 * No incluye trazados de senderos (no se inventan): sirve para cargar los puntos en apps de
 * senderismo o mapas sin conexión (OsmAnd, Organic Maps, Komoot, Wikiloc…) y navegar hasta ellos.
 */
export function gpxDeSitios(municipio: string, sitios: SitioTuristico[], sitio: string, slug: string) {
  const puntos = sitios.filter((s) => s.punto);
  const wpts = puntos.map((s) => {
    const p = s.punto!;
    const aviso = p.zona ? 'Punto aproximado de la zona, no la entrada exacta. ' : '';
    const desc = `${aviso}${s.descripcion}${s.dato ? ` ${s.dato}` : ''} Fuente del punto: ${p.fuente}.`;
    return [
      `  <wpt lat="${p.lat.toFixed(6)}" lon="${p.lng.toFixed(6)}">`,
      `    <name>${escaparXml(s.nombre)}</name>`,
      `    <desc>${escaparXml(desc)}</desc>`,
      `    <type>${escaparXml(s.tipo)}</type>`,
      '  </wpt>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="TravelCol.online" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">',
    '  <metadata>',
    `    <name>${escaparXml(`Sitios turísticos de ${municipio}`)}</name>`,
    `    <desc>${escaparXml('Puntos para orientarse, no reemplazan a un guía local. Datos de OpenStreetMap y fuentes públicas citadas en cada punto.')}</desc>`,
    `    <link href="${escaparXml(`${sitio}/destinos/${slug}`)}"><text>TravelCol.online</text></link>`,
    '  </metadata>',
    ...wpts,
    '</gpx>',
    '',
  ].join('\n');
}
