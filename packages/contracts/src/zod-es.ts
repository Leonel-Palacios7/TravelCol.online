import { z } from 'zod';

/** Mensajes de validación claros en español para quien llena un formulario. */
export const mensajeZodEs = (issue: z.core.$ZodRawIssue): string | undefined => {
  const i = issue as z.core.$ZodRawIssue & Record<string, unknown>;
  switch (i.code) {
    case 'invalid_type':
      return i.input === undefined || i.input === null || i.input === '' ? 'Este campo es obligatorio' : 'El valor no es válido';
    case 'too_small':
      if (i.origin === 'string') return Number(i.minimum) <= 1 ? 'Este campo es obligatorio' : `Escribe al menos ${i.minimum} caracteres`;
      if (i.origin === 'array' || i.origin === 'set') return `Elige al menos ${i.minimum}`;
      return `Debe ser ${i.inclusive ? 'mayor o igual a' : 'mayor que'} ${i.minimum}`;
    case 'too_big':
      if (i.origin === 'string') return `Máximo ${i.maximum} caracteres`;
      if (i.origin === 'array' || i.origin === 'set') return `Máximo ${i.maximum} elementos`;
      return `Debe ser ${i.inclusive ? 'menor o igual a' : 'menor que'} ${i.maximum}`;
    case 'invalid_format':
      if (i.format === 'email') return 'Escribe un correo válido, por ejemplo nombre@correo.com';
      if (i.format === 'url') return 'Escribe una dirección web válida (https://…)';
      if (i.format === 'uuid') return 'Identificador no válido';
      if (i.format === 'date' || i.format === 'datetime') return 'Fecha no válida';
      return 'El formato no es válido';
    case 'invalid_value':
      return 'Elige una de las opciones';
    case 'not_multiple_of':
      return `Debe ser múltiplo de ${i.divisor}`;
    case 'unrecognized_keys':
      return 'Hay campos que no se esperaban';
    default:
      return undefined; // usa la traducción oficial de Zod
  }
};

let actual: 'es' | 'en' | null = null;
/** Activa los mensajes en español. Llamar al iniciar la app (web y API). */
export function zodEnEspanol(): void {
  if (actual === 'es') return;
  actual = 'es';
  z.config(z.locales.es());
  z.config({ customError: mensajeZodEs });
}

/** Mensajes de Zod en inglés (la web cuando la persona elige English). */
export function zodEnIngles(): void {
  if (actual === 'en') return;
  actual = 'en';
  z.config(z.locales.en());
  z.config({ customError: undefined });
}
