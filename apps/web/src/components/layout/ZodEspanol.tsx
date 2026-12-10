'use client';
import { zodEnEspanol, zodEnIngles } from '@travelcol/contracts';
import { useIdioma } from '@/lib/i18n/cliente';

// Se ejecuta al cargar el paquete del navegador: por defecto, errores en español.
zodEnEspanol();

/** Ajusta el idioma de los mensajes de validación al idioma elegido. */
export function ZodEspanol() {
  if (useIdioma() === 'en') zodEnIngles();
  else zodEnEspanol();
  return null;
}
