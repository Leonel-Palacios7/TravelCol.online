import { addDays, daysBetween } from './dates';
import { festivosColombia } from './festivos';

/**
 * Fechas de fiesta por municipio y fechas especiales de Colombia, sin textos largos.
 * Sirven para decidir qué semanas se venden como vitrina de temporada (API y web).
 * Mantener en sincronía con las fiestas de apps/web/src/lib/historia.ts.
 */
export interface FechaFiesta { ambito: string; mes: number; dia: number; dias?: number; nombre: string }

export const FIESTAS_MUNICIPIOS: FechaFiesta[] = [
  { ambito: 'villeta', mes: 1, dia: 22, dias: 4, nombre: 'Festival Turístico y Reinado Nacional de la Panela' },
  { ambito: 'villeta', mes: 8, dia: 15, nombre: 'Festival Departamental de Bandas' },
  { ambito: 'villeta', mes: 9, dia: 29, nombre: 'Fundación de Villeta y día de San Miguel Arcángel' },
  { ambito: 'sasaima', mes: 6, dia: 3, nombre: 'Fundación de Sasaima' },
  { ambito: 'sasaima', mes: 9, dia: 10, nombre: 'Fiestas de San Nicolás de Tolentino' },
  { ambito: 'la-vega', mes: 6, dia: 12, nombre: 'Fundación de La Vega' },
  { ambito: 'la-vega', mes: 6, dia: 15, dias: 3, nombre: 'Festival de Tunas' },
];

/** Fechas especiales de Colombia de temporada alta (todas los municipios). */
export const FECHAS_TEMPORADA: FechaFiesta[] = [
  { ambito: 'colombia', mes: 1, dia: 1, nombre: 'Año Nuevo' },
  { ambito: 'colombia', mes: 12, dia: 7, nombre: 'Noche de Velitas' },
  { ambito: 'colombia', mes: 12, dia: 16, dias: 9, nombre: 'Novena de Aguinaldos' },
  { ambito: 'colombia', mes: 12, dia: 25, nombre: 'Navidad' },
  { ambito: 'colombia', mes: 12, dia: 31, nombre: 'Fin de año' },
];

const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);

/** Lunes de la semana de un día (AAAA-MM-DD). */
export function lunesDe(dia: string): string {
  const dow = new Date(`${dia}T00:00:00Z`).getUTCDay(); // 0 domingo
  return addDays(dia, -((dow + 6) % 7));
}

export interface SemanaTemporada {
  /** Lunes de la semana. */
  inicio: string;
  /** Domingo de la semana. */
  fin: string;
  /** Qué la hace temporada: fiestas del municipio, fechas especiales o festivos. */
  motivos: string[];
}

/**
 * Semanas de temporada (lunes a domingo) de un municipio entre dos días: las que tienen una fiesta
 * del municipio, una fecha especial de Colombia o un festivo (puente).
 */
export function semanasDeTemporada(municipio: string, desde: string, hasta: string): SemanaTemporada[] {
  const porSemana = new Map<string, Set<string>>();
  const marcar = (dia: string, motivo: string) => {
    if (dia < lunesDe(desde) || dia > hasta) return;
    const l = lunesDe(dia);
    if (!porSemana.has(l)) porSemana.set(l, new Set());
    porSemana.get(l)!.add(motivo);
  };
  const y0 = Number(desde.slice(0, 4));
  const y1 = Number(hasta.slice(0, 4));
  for (let y = y0; y <= y1; y++) {
    for (const f of [...FIESTAS_MUNICIPIOS.filter((x) => x.ambito === municipio), ...FECHAS_TEMPORADA]) {
      const ini = ymd(y, f.mes, f.dia);
      for (let i = 0; i < (f.dias ?? 1); i++) marcar(addDays(ini, i), f.nombre);
    }
    for (const d of festivosColombia(y)) marcar(d, 'Festivo (puente)');
  }
  return [...porSemana.entries()]
    .filter(([l]) => daysBetween(desde, addDays(l, 6)) >= 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([inicio, m]) => ({ inicio, fin: addDays(inicio, 6), motivos: [...m] }));
}

export const esSemanaDeTemporada = (municipio: string, lunes: string) =>
  lunesDe(lunes) === lunes && semanasDeTemporada(municipio, lunes, addDays(lunes, 6)).some((s) => s.inicio === lunes);
