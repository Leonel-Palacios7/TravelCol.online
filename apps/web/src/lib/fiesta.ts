import { todayInBogota } from '@travelcol/contracts';
import { fiestasDeHoy, NOMBRE_AMBITO } from './historia';

export interface FiestaActiva {
  titulo: string;
  detalle: string;
}

/**
 * Fiesta del día (hora de Colombia) para vestir de fiesta el inicio o el mapa. `ambito` limita a
 * Colombia + ese municipio. `?fiesta=demo` en la URL fuerza el modo para revisarlo cualquier día.
 */
export function fiestaActiva({ ambito, demo }: { ambito?: string; demo?: boolean } = {}): FiestaActiva | null {
  if (demo) return { titulo: 'Vista previa del modo fiesta', detalle: 'así se ve en las fechas especiales' };
  const hoy = fiestasDeHoy(todayInBogota()).filter((f) => !ambito || f.ambito === 'colombia' || f.ambito === ambito);
  const f = hoy.find((x) => x.ambito !== 'colombia') ?? hoy[0];
  if (!f) return null;
  return { titulo: f.nombre, detalle: NOMBRE_AMBITO[f.ambito] ?? '' };
}
