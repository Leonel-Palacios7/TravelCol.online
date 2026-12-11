/**
 * Pueblo Seguro: líneas nacionales de emergencia y consejos para el viajero.
 * Solo números verificados en fuentes oficiales o de prensa que citan a la entidad:
 * - 123, 155, 165 y #767: Policía Nacional (publicado en Portafolio, «No solo es el 123»).
 * - #767: INVÍAS, estado de vías, grúas y ambulancias en carretera (bogota.gov.co).
 * - 119 Bomberos, 132 Cruz Roja, 144 Defensa Civil (cali.gov.co, organismos de socorro).
 * Los teléfonos de hospitales y estaciones locales NO se inventan: se muestran los lugares de
 * OpenStreetMap del municipio con su ubicación y la ruta para llegar.
 */
import { par, type Par } from '@/lib/i18n/idioma';

export interface LineaEmergencia {
  numero: string;
  /** Lo que se marca en el teléfono (tel:). */
  marcar: string;
  nombre: Par;
  cuando: Par;
  principal?: boolean;
}

export const LINEAS_EMERGENCIA: LineaEmergencia[] = [
  { numero: '123', marcar: '123', principal: true, nombre: par('Línea única de emergencias', 'Single emergency line'), cuando: par('Policía, ambulancia, bomberos: cualquier emergencia. Gratis desde celular y fijo.', 'Police, ambulance, fire: any emergency. Free from mobile and landline.') },
  { numero: '#767', marcar: '#767', nombre: par('Seguridad vial (INVÍAS)', 'Road safety (INVÍAS)'), cuando: par('Accidentes o varadas en carretera, estado de las vías, grúa y ambulancia.', 'Road accidents or breakdowns, road conditions, tow truck and ambulance.') },
  { numero: '119', marcar: '119', nombre: par('Bomberos', 'Fire department'), cuando: par('Incendios, rescates, inundaciones.', 'Fires, rescues, floods.') },
  { numero: '132', marcar: '132', nombre: par('Cruz Roja', 'Red Cross'), cuando: par('Atención prehospitalaria y desastres.', 'Pre-hospital care and disasters.') },
  { numero: '144', marcar: '144', nombre: par('Defensa Civil', 'Civil Defense'), cuando: par('Emergencias por lluvias, crecientes y derrumbes.', 'Emergencies from rain, flash floods and landslides.') },
  { numero: '155', marcar: '155', nombre: par('Orientación a mujeres víctimas de violencia', 'Support for women facing violence'), cuando: par('Atención las 24 horas, confidencial.', '24-hour confidential support.') },
  { numero: '165', marcar: '165', nombre: par('Antisecuestro y antiextorsión (Gaula)', 'Anti-kidnapping and extortion (Gaula)'), cuando: par('Llamadas extorsivas o amenazas.', 'Extortion calls or threats.') },
];

export const FUENTES_LINEAS = [
  { nombre: 'Portafolio: líneas de emergencia de la Policía Nacional', url: 'https://www.portafolio.co/tendencias/sociales/no-solo-es-el-123-la-lista-de-todas-las-lineas-de-emergencia-en-colombia-619322' },
  { nombre: 'Alcaldía de Bogotá: línea #767', url: 'https://bogota.gov.co/mi-ciudad/movilidad/para-que-sirve-la-linea-767-en-las-carreteras-de-colombia-en-viajes' },
  { nombre: 'Alcaldía de Cali: organismos de socorro', url: 'https://www.cali.gov.co/gestiondelriesgo/publicaciones/170386/como-acudir-a-los-organismos-de-socorro-de-la-ciudad/' },
];

export const CONSEJOS_SEGURIDAD: Array<{ titulo: Par; texto: Par }> = [
  { titulo: par('Ríos y cascadas', 'Rivers and waterfalls'), texto: par('No te bañes si el agua baja turbia o con más fuerza: puede venir una creciente. Sal del cauce ante lluvia en la parte alta.', 'Do not swim if the water turns muddy or stronger: a flash flood may be coming. Leave the riverbed if it rains upstream.') },
  { titulo: par('Senderos', 'Trails'), texto: par('Avisa tu ruta y hora de regreso, ve con guía local en caminos que no conoces y lleva linterna aunque salgas de día.', 'Share your route and return time, go with a local guide on unknown trails and carry a flashlight even in daytime.') },
  { titulo: par('Calor y sol', 'Heat and sun'), texto: par('Hidrátate, usa protector solar y evita el sol fuerte entre 11 a. m. y 3 p. m.', 'Stay hydrated, wear sunscreen and avoid strong sun between 11 a.m. and 3 p.m.') },
  { titulo: par('Carretera', 'On the road'), texto: par('Revisa el estado de la vía antes de salir (#767) y evita viajar de noche por vías rurales.', 'Check road conditions before leaving (#767) and avoid driving rural roads at night.') },
  { titulo: par('Dinero y documentos', 'Money and documents'), texto: par('Usa cajeros dentro de bancos o centros comerciales y guarda una copia digital de tu documento.', 'Use ATMs inside banks or malls and keep a digital copy of your ID.') },
  { titulo: par('Paga dentro de TravelCol', 'Pay inside TravelCol'), texto: par('Las reservas pagadas aquí quedan protegidas por nuestras reglas de cancelación y reembolso. Desconfía de quien te pida pagar por fuera.', 'Bookings paid here are covered by our cancellation and refund rules. Be wary of anyone asking you to pay outside the platform.') },
];

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
