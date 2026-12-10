/**
 * Servicios públicos, bancos y puntos clave de cada municipio. SOLO se muestran en los mapas.
 *
 * Fuente: OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL), consultado el
 * 10 de diciembre de 2026 dentro del límite administrativo de cada municipio. `aprox: true` marca un
 * punto cuya dirección está confirmada pero cuya posición exacta no está en OpenStreetMap.
 * Para agregar o corregir un punto, edita esta lista (o mejor: corrígelo en OpenStreetMap).
 */
export type TipoServicio = 'alcaldia' | 'policia' | 'salud' | 'educacion' | 'banco' | 'cajero' | 'gobierno' | 'transporte' | 'mercado';

export interface ServicioMunicipal {
  tipo: TipoServicio;
  nombre: string;
  lat: number;
  lng: number;
  direccion?: string;
  aprox?: boolean;
}

/** Orden, etiqueta y color de cada tipo (colores del proyecto y tonos de mapa). */
export const TIPOS_SERVICIO: Record<TipoServicio, { etiqueta: string; color: string }> = {
  alcaldia: { etiqueta: 'Alcaldía', color: '#17403c' },
  policia: { etiqueta: 'Policía', color: '#1f4e8c' },
  salud: { etiqueta: 'Hospital y salud', color: '#c0392b' },
  educacion: { etiqueta: 'Colegios y educación', color: '#7a5bd6' },
  banco: { etiqueta: 'Bancos', color: '#d9701c' },
  cajero: { etiqueta: 'Cajeros', color: '#c58a12' },
  gobierno: { etiqueta: 'Entidades públicas', color: '#2a645e' },
  transporte: { etiqueta: 'Transporte', color: '#5b6770' },
  mercado: { etiqueta: 'Plaza de mercado', color: '#4f7a28' },
};

/** Centro de cada municipio (para saber qué capa mostrar en un mapa con negocios). */
export const CENTROS: Record<string, { lat: number; lng: number }> = {
  villeta: { lat: 5.0136, lng: -74.4718 },
  sasaima: { lat: 4.965, lng: -74.4347 },
  'la-vega': { lat: 4.9973, lng: -74.3393 },
};

export const SERVICIOS_MUNICIPIO: Record<string, ServicioMunicipal[]> = {
  villeta: [
    { tipo: 'alcaldia', nombre: 'Alcaldía Municipal de Villeta', lat: 5.01076, lng: -74.47016 },
    { tipo: 'policia', nombre: 'Estación de Policía de Villeta', lat: 5.01024, lng: -74.47111 },
    { tipo: 'salud', nombre: 'Hospital Salazar de Villeta', lat: 5.0066, lng: -74.47012 },
    { tipo: 'salud', nombre: 'Unidad Médica · sede principal', lat: 5.01109, lng: -74.47104 },
    { tipo: 'salud', nombre: 'Unidad Médica · sede 1', lat: 5.01133, lng: -74.47105 },
    { tipo: 'salud', nombre: 'Unidad Médica · sede 2', lat: 5.01037, lng: -74.47273 },
    { tipo: 'educacion', nombre: 'Colegio Divino Pastor', lat: 5.00935, lng: -74.47664 },
    { tipo: 'educacion', nombre: 'Colegio Cristiano Integral', lat: 5.00914, lng: -74.47706 },
    { tipo: 'educacion', nombre: 'Escuela rural de Cune', lat: 5.0341, lng: -74.50251 },
    { tipo: 'educacion', nombre: 'Escuela rural Quebrada Honda', lat: 5.0281, lng: -74.52147 },
    { tipo: 'educacion', nombre: 'Escuela rural Mabe', lat: 4.96976, lng: -74.47687 },
    { tipo: 'banco', nombre: 'Bancolombia', lat: 5.01181, lng: -74.47067 },
    { tipo: 'banco', nombre: 'Banco de Bogotá', lat: 5.01115, lng: -74.47091 },
    { tipo: 'banco', nombre: 'Banco W', lat: 5.0121, lng: -74.47079 },
    { tipo: 'gobierno', nombre: 'Instituto Colombiano de Bienestar Familiar (ICBF)', lat: 5.0116, lng: -74.47409 },
    { tipo: 'mercado', nombre: 'Plaza de mercado de Villeta', lat: 5.00968, lng: -74.4714 },
    { tipo: 'transporte', nombre: 'Expreso Bolivariano', lat: 5.00772, lng: -74.47405 },
    { tipo: 'transporte', nombre: 'Flota Santafé', lat: 5.01298, lng: -74.47116 },
    { tipo: 'transporte', nombre: 'Flota Águila', lat: 5.0131, lng: -74.47043 },
  ],
  sasaima: [
    { tipo: 'alcaldia', nombre: 'Alcaldía Municipal de Sasaima', lat: 4.96347, lng: -74.43435 },
    { tipo: 'policia', nombre: 'Estación de Policía de Sasaima', lat: 4.9644, lng: -74.4352, direccion: 'Carrera 3 con calle 7, esquina', aprox: true },
    { tipo: 'salud', nombre: 'Hospital Hilario Lugo', lat: 4.96469, lng: -74.43664 },
    { tipo: 'educacion', nombre: 'Universidad de La Salle · sede Sasaima', lat: 4.9672, lng: -74.43659 },
  ],
  'la-vega': [
    { tipo: 'alcaldia', nombre: 'Alcaldía Municipal de La Vega', lat: 4.99956, lng: -74.34001 },
    { tipo: 'policia', nombre: 'Estación de Policía de La Vega', lat: 4.99835, lng: -74.34059, direccion: 'Carrera 4' },
    { tipo: 'salud', nombre: 'Hospital San Antonio de La Vega', lat: 4.99741, lng: -74.34079 },
    { tipo: 'educacion', nombre: 'IED Ricardo Hinestrosa Daza', lat: 4.99209, lng: -74.33288 },
    { tipo: 'educacion', nombre: 'Escuela rural Petaqueros', lat: 5.03742, lng: -74.37346 },
    { tipo: 'educacion', nombre: 'Escuela rural vereda Nagüy', lat: 5.01784, lng: -74.31561 },
    { tipo: 'banco', nombre: 'Bancolombia', lat: 5.00057, lng: -74.33976 },
    { tipo: 'banco', nombre: 'Banco de Bogotá', lat: 4.99867, lng: -74.34081 },
    { tipo: 'banco', nombre: 'Cooptenjo (cooperativa financiera)', lat: 4.99944, lng: -74.33974 },
    { tipo: 'cajero', nombre: 'Cajero Bancolombia', lat: 4.99882, lng: -74.34083 },
    { tipo: 'cajero', nombre: 'Cajero BBVA', lat: 4.99878, lng: -74.34081 },
    { tipo: 'cajero', nombre: 'Cajero Davivienda', lat: 4.99823, lng: -74.34002 },
    { tipo: 'gobierno', nombre: 'Notaría Única de La Vega', lat: 4.99996, lng: -74.34124 },
    { tipo: 'transporte', nombre: 'Flota Águila', lat: 4.99917, lng: -74.34043 },
    { tipo: 'transporte', nombre: 'Colectivos a Nagüy', lat: 5.00076, lng: -74.33947 },
  ],
};

/** Municipios cuyo centro está a menos de `km` de alguno de los puntos dados. */
export function municipiosCercanos(puntos: Array<{ lat: number; lng: number }>, km = 6): string[] {
  const r = (x: number) => (x * Math.PI) / 180;
  const dist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
    return 12_742 * Math.asin(Math.sqrt(h));
  };
  return Object.entries(CENTROS).filter(([, c]) => puntos.some((p) => dist(p, c) <= km)).map(([slug]) => slug);
}
