'use client';

import { LOGOS_VECTOR } from './logos-data';
import { useTr } from '@/lib/i18n/cliente';

/** Medios de pago que muestra TravelCol. Wompi cobra en pesos; PayPal en dólares. */
export type MedioPago = 'pse' | 'nequi' | 'daviplata' | 'visa' | 'mastercard' | 'americanexpress' | 'paypal' | 'wompi';

export const MEDIOS_WOMPI: MedioPago[] = ['pse', 'nequi', 'daviplata', 'visa', 'mastercard'];
export const MEDIOS_TODOS: MedioPago[] = [...MEDIOS_WOMPI, 'paypal'];

const NOMBRES: Record<MedioPago, string> = {
  pse: 'PSE',
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  visa: 'Visa',
  mastercard: 'Mastercard',
  americanexpress: 'American Express',
  paypal: 'PayPal',
  wompi: 'Wompi',
};

/**
 * Logos oficiales guardados como archivo en public/pagos/. Al tener el archivo de la marca,
 * se agrega aquí y reemplaza la etiqueta de texto en todo el sitio.
 */
const LOGOS_ARCHIVO: Partial<Record<MedioPago, string>> = {};

interface Props {
  metodos?: MedioPago[];
  /** sm: footer y textos; md: paneles de pago. */
  tamano?: 'sm' | 'md';
  className?: string;
  etiqueta?: string;
}

/** Fila de logos de medios de pago, sobre fichas blancas para que cada marca conserve su color. */
export function LogosPago({ metodos = MEDIOS_TODOS, tamano = 'sm', className = '', etiqueta }: Props) {
  const tr = useTr();
  etiqueta ??= tr("Medios de pago aceptados", "Accepted payment methods");
  const ficha = tamano === 'md' ? 'h-9 min-w-14 px-2.5' : 'h-7 min-w-11 px-2';
  const icono = tamano === 'md' ? 'h-5' : 'h-4';
  return (
    <ul className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label={etiqueta} data-testid="logos-pago">
      {metodos.map((m) => {
        const vector = m in LOGOS_VECTOR ? LOGOS_VECTOR[m as keyof typeof LOGOS_VECTOR] : null;
        const archivo = LOGOS_ARCHIVO[m];
        return (
          <li
            key={m}
            className={`inline-flex items-center justify-center rounded-md bg-white shadow-sm ring-1 ring-selva-900/10 ${ficha}`}
            title={NOMBRES[m]}
          >
            {archivo ? (
              <img src={archivo} alt={NOMBRES[m]} className={`${icono} w-auto`} />
            ) : vector ? (
              <svg role="img" viewBox="0 0 24 24" className={`${icono} w-auto`} fill={vector.color} aria-label={NOMBRES[m]}>
                <path d={vector.d} />
              </svg>
            ) : (
              <span className="text-[11px] font-bold tracking-tight text-tinta">{NOMBRES[m]}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Un solo logo vectorial (por ejemplo dentro del botón de PayPal). Decorativo: el botón ya dice la marca. */
export function LogoMarca({ medio, className = 'h-5 w-auto', color }: { medio: keyof typeof LOGOS_VECTOR; className?: string; color?: string }) {
  const v = LOGOS_VECTOR[medio];
  return (
    <svg viewBox="0 0 24 24" className={className} fill={color ?? v.color} aria-hidden focusable="false">
      <path d={v.d} />
    </svg>
  );
}
