/**
 * Opciones listas para el formulario de habitaciones: el hotel escoge en vez de escribir, y siempre
 * queda "Otro" para lo que no esté. Los valores son texto/números normales, así que el contrato de la
 * API no cambia.
 */

export interface TipoHabitacion {
  nombre: string;
  camas: string;
  huespedes: number;
}

export const TIPOS_HABITACION: TipoHabitacion[] = [
  { nombre: 'Sencilla', camas: '1 cama sencilla', huespedes: 1 },
  { nombre: 'Doble estándar', camas: '1 cama doble', huespedes: 2 },
  { nombre: 'Doble superior', camas: '1 cama queen', huespedes: 2 },
  { nombre: 'Matrimonial', camas: '1 cama king', huespedes: 2 },
  { nombre: 'Doble con dos camas (twin)', camas: '2 camas sencillas', huespedes: 2 },
  { nombre: 'Triple', camas: '1 cama doble y 1 sencilla', huespedes: 3 },
  { nombre: 'Cuádruple', camas: '2 camas dobles', huespedes: 4 },
  { nombre: 'Familiar', camas: '1 cama doble y 2 sencillas', huespedes: 4 },
  { nombre: 'Suite junior', camas: '1 cama queen y 1 sofá cama', huespedes: 3 },
  { nombre: 'Suite', camas: '1 cama king y 1 sofá cama', huespedes: 3 },
  { nombre: 'Cabaña', camas: '1 cama doble y 2 sencillas', huespedes: 4 },
  { nombre: 'Glamping', camas: '1 cama queen', huespedes: 2 },
  { nombre: 'Habitación compartida (hostal)', camas: '3 camarotes (6 camas)', huespedes: 6 },
  { nombre: 'Apartamento', camas: '1 cama doble y 1 sofá cama', huespedes: 4 },
];

export const CAMAS = [
  '1 cama sencilla',
  '2 camas sencillas',
  '1 cama semidoble',
  '1 cama doble',
  '1 cama queen',
  '1 cama king',
  '1 cama doble y 1 sencilla',
  '1 cama doble y 2 sencillas',
  '2 camas dobles',
  '1 cama queen y 1 sofá cama',
  '1 cama king y 1 sofá cama',
  '1 cama doble y 1 sofá cama',
  '2 camarotes (4 camas)',
  '3 camarotes (6 camas)',
];

export const DESCRIPCIONES = [
  'Habitación cómoda y fresca, con baño privado y agua caliente. Ideal para descansar después de un día de paseo.',
  'Habitación amplia con buena ventilación, ventilador y vista al jardín. Ropa de cama y toallas incluidas.',
  'Habitación con aire acondicionado, televisor y Wi-Fi, cerca de la piscina y las zonas comunes.',
  'Espacio pensado para familias: camas para todos, baño privado y espacio para guardar el equipaje.',
  'Habitación con balcón y vista a las montañas; tranquila, iluminada y con baño privado.',
  'Cabaña independiente rodeada de naturaleza, con zona de descanso y parqueadero cerca.',
];

export const HUESPEDES = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30];
export const UNIDADES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
export const PRECIOS = [50_000, 60_000, 80_000, 100_000, 120_000, 150_000, 180_000, 200_000, 250_000, 300_000, 350_000, 400_000, 500_000, 700_000, 1_000_000];

export const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;
