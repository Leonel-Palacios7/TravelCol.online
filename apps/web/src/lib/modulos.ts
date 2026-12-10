/**
 * Interruptores de lanzamiento (mismas variables que la API: MODULO_EXPERIENCIAS, MODULO_HOSPEDAJE,
 * MODULO_PAYPAL). Encendidos por defecto. Se leen en el servidor; cambiar uno requiere reiniciar
 * (y, para páginas estáticas, volver a construir) la web.
 */
export type Modulo = 'experiencias' | 'hospedaje' | 'paypal';

const apagado = (v: string | undefined) => /^(false|0|no|off)$/i.test((v ?? '').trim());

export function modulos(): Record<Modulo, boolean> {
  return {
    experiencias: !apagado(process.env.MODULO_EXPERIENCIAS),
    hospedaje: !apagado(process.env.MODULO_HOSPEDAJE),
    paypal: !apagado(process.env.MODULO_PAYPAL),
  };
}

export const moduloActivo = (m: Modulo) => modulos()[m];

/** Rutas de la web que pertenecen a cada módulo (el proxy las responde con 404 si está apagado). */
export const RUTAS_MODULO: Record<Exclude<Modulo, 'paypal'>, RegExp[]> = {
  experiencias: [
    /^\/experiencias(\/|$)/, /^\/proveedores(\/|$)/, /^\/operadores(\/|$)/, /^\/proveedor(\/|$)/,
    /^\/reservas(\/|$)/, /^\/cuenta\/ser-proveedor(\/|$)/, /^\/cuenta\/reservas(\/|$)/, /^\/legal\/proveedores$/,
  ],
  hospedaje: [/^\/cuenta\/hospedajes(\/|$)/, /^\/cuenta\/negocios\/[^/]+\/hospedaje(\/|$)/],
};

export function rutaApagada(pathname: string): boolean {
  const m = modulos();
  return (Object.keys(RUTAS_MODULO) as Array<keyof typeof RUTAS_MODULO>).some((k) => !m[k] && RUTAS_MODULO[k].some((r) => r.test(pathname)));
}
