/**
 * Fechas de hospedaje sin dependencias (se pueden usar en el navegador sin cargar Zod).
 * Las fechas son días calendario de Colombia en formato "AAAA-MM-DD".
 */
export const MAX_NIGHTS = 30;
/** Hasta cuántos días adelante se puede reservar o editar el calendario. */
export const LODGING_HORIZON_DAYS = 365;
export const LODGING_AMENITIES = [
  'wifi', 'aire', 'ventilador', 'tv', 'bano-privado', 'agua-caliente', 'desayuno', 'piscina', 'parqueadero', 'mascotas', 'cocina', 'balcon',
] as const;
export const AMENITY_LABELS: Record<(typeof LODGING_AMENITIES)[number], string> = {
  wifi: 'Wi-Fi', aire: 'Aire acondicionado', ventilador: 'Ventilador', tv: 'Televisor', 'bano-privado': 'Baño privado',
  'agua-caliente': 'Agua caliente', desayuno: 'Desayuno incluido', piscina: 'Piscina', parqueadero: 'Parqueadero',
  mascotas: 'Acepta mascotas', cocina: 'Cocina', balcon: 'Balcón o terraza',
};
const DAY_MS = 86_400_000;
const dayNum = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY_MS;
export const addDays = (d: string, n: number) => new Date((dayNum(d) + n) * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => dayNum(b) - dayNum(a);
/** Hoy en Colombia (UTC−5), "AAAA-MM-DD". */
export function todayInBogota(now = new Date()) {
  return new Date(now.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
}
/** Noches de una estadía: [entrada, salida). */
export function stayNights(checkIn: string, checkOut: string): string[] {
  const n = daysBetween(checkIn, checkOut);
  return Array.from({ length: Math.max(0, n) }, (_, i) => addDays(checkIn, i));
}
export const LODGING_CHECKIN_HOUR = 15;
export const checkInInstant = (d: string) => new Date(`${d}T${String(LODGING_CHECKIN_HOUR + 5).padStart(2, '0')}:00:00Z`);
