import { z } from 'zod';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const timeRangeSchema = z
  .object({
    day: z.number().int().min(0).max(6),
    open: z.string().regex(HHMM, 'Usa el formato HH:MM'),
    close: z.string().regex(HHMM, 'Usa el formato HH:MM'),
  })
  .strict()
  .refine((r) => r.open !== r.close, { message: 'La apertura y el cierre no pueden ser iguales', path: ['close'] });

export const weeklyHoursSchema = z
  .array(timeRangeSchema)
  .max(21)
  .refine((rs) => [0, 1, 2, 3, 4, 5, 6].every((d) => rs.filter((r) => r.day === d).length <= 3), { message: 'Máximo tres franjas por día' });
