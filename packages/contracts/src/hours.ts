import { z } from 'zod';

/**
 * Horario semanal de un negocio. Cada día (0 = lunes … 6 = domingo) tiene 0, 1 o 2 tramos
 * "HH:MM"–"HH:MM" en hora de Colombia. Un día sin tramos = cerrado. "24:00" = medianoche.
 * Ejemplo: panadería que cierra a mediodía → [{ d: 0, abre: '06:00', cierra: '12:00' }, { d: 0, abre: '14:00', cierra: '20:00' }].
 */
export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

const hora = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/, 'Usa el formato HH:MM');
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

export const businessHourSchema = z
  .object({ d: z.number().int().min(0).max(6), abre: hora, cierra: hora })
  .strict()
  .refine((t) => minutos(t.cierra) > minutos(t.abre), { message: 'La hora de cierre debe ser posterior a la de apertura' });
export type BusinessHour = z.infer<typeof businessHourSchema>;

export const weeklyHoursSchema = z
  .array(businessHourSchema)
  .max(14)
  .superRefine((tramos, ctx) => {
    for (let d = 0; d < 7; d++) {
      const delDia = tramos.filter((t) => t.d === d).sort((a, b) => minutos(a.abre) - minutos(b.abre));
      if (delDia.length > 2) ctx.addIssue({ code: 'custom', message: `${DIAS_SEMANA[d]}: máximo dos horarios por día` });
      for (let i = 1; i < delDia.length; i++) {
        if (minutos(delDia[i]!.abre) < minutos(delDia[i - 1]!.cierra)) {
          ctx.addIssue({ code: 'custom', message: `${DIAS_SEMANA[d]}: los horarios se cruzan` });
        }
      }
    }
  });

/** Colombia no tiene horario de verano: siempre UTC−5. */
const OFFSET_COLOMBIA_MIN = -5 * 60;

/** Día de la semana (0 = lunes) y minuto del día en Colombia para un instante dado. */
export function ahoraEnColombia(instante: Date = new Date()) {
  const local = new Date(instante.getTime() + OFFSET_COLOMBIA_MIN * 60_000);
  const dia = (local.getUTCDay() + 6) % 7;
  return { dia, minuto: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

/** "07:30" → "7:30 a. m."; "24:00" → "12:00 a. m." (formato colombiano). */
export function formatoHora(h: string) {
  const total = minutos(h) % (24 * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  const sufijo = hh < 12 ? 'a. m.' : 'p. m.';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${sufijo}`;
}

export function tramosDelDia(tramos: readonly BusinessHour[], dia: number) {
  return tramos.filter((t) => t.d === dia).sort((a, b) => minutos(a.abre) - minutos(b.abre));
}

export type EstadoHorario =
  | { abierto: true; texto: string; cierraPronto: boolean }
  | { abierto: false; texto: string };

/**
 * ¿Está abierto ahora? Devuelve también un texto corto para mostrar:
 * "Abierto · cierra a las 8 p. m.", "Cerrado · abre mañana a las 7 a. m.", etc.
 */
export function estadoHorario(tramos: readonly BusinessHour[] | null | undefined, instante: Date = new Date()): EstadoHorario | null {
  if (!tramos || tramos.length === 0) return null;
  const { dia, minuto } = ahoraEnColombia(instante);
  for (const t of tramosDelDia(tramos, dia)) {
    if (minuto >= minutos(t.abre) && minuto < minutos(t.cierra)) {
      const faltan = minutos(t.cierra) - minuto;
      if (t.abre === '00:00' && t.cierra === '24:00') return { abierto: true, cierraPronto: false, texto: 'Abierto las 24 horas' };
      return { abierto: true, cierraPronto: faltan <= 60, texto: t.cierra === '24:00' ? 'Abierto · cierra a medianoche' : `Abierto · cierra a las ${formatoHora(t.cierra)}` };
    }
  }
  // Cerrado: buscar la próxima apertura (hoy más tarde o en los próximos 7 días).
  for (let i = 0; i < 8; i++) {
    const d = (dia + i) % 7;
    const proximo = tramosDelDia(tramos, d).find((t) => i > 0 || minutos(t.abre) > minuto);
    if (proximo) {
      const cuando = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${DIAS_SEMANA[d]!.toLowerCase()}`;
      return { abierto: false, texto: `Cerrado · abre ${cuando} a las ${formatoHora(proximo.abre)}` };
    }
  }
  return { abierto: false, texto: 'Cerrado' };
}

/** "7 a. m.–8 p. m."; un día completo se muestra como "24 horas". */
export function textoTramo(t: BusinessHour) {
  return t.abre === '00:00' && t.cierra === '24:00' ? '24 horas' : `${formatoHora(t.abre)}–${formatoHora(t.cierra)}`;
}

/** Resumen legible por día, agrupando días seguidos con el mismo horario: "Lun–Vie: 7 a. m.–8 p. m.". */
export function resumenHorario(tramos: readonly BusinessHour[]) {
  const texto = (d: number) => {
    const t = tramosDelDia(tramos, d);
    return t.length ? t.map(textoTramo).join(', ') : 'Cerrado';
  };
  const grupos: Array<{ desde: number; hasta: number; texto: string }> = [];
  for (let d = 0; d < 7; d++) {
    const actual = texto(d);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.texto === actual) ultimo.hasta = d;
    else grupos.push({ desde: d, hasta: d, texto: actual });
  }
  return grupos.map((g) => ({
    dias: g.desde === g.hasta ? DIAS_CORTOS[g.desde]! : `${DIAS_CORTOS[g.desde]}–${DIAS_CORTOS[g.hasta]}`,
    texto: g.texto,
  }));
}
