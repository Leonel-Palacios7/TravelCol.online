import { CanActivate, ExecutionContext, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { env } from '../config/env';

/**
 * Interruptores de lanzamiento: permiten salir por fases (por ejemplo, solo el directorio de
 * comercios) sin borrar código. Un módulo apagado responde 404 en sus rutas y desaparece de la web.
 * La web lee las mismas variables (MODULO_*), así que ambos servicios deben tener los mismos valores.
 */
export type Modulo = 'experiencias' | 'hospedaje' | 'paypal';
export const MODULO = 'modulo';

export function modulosActivos(): Record<Modulo, boolean> {
  const e = env();
  return { experiencias: e.MODULO_EXPERIENCIAS, hospedaje: e.MODULO_HOSPEDAJE, paypal: e.MODULO_PAYPAL };
}

export const moduloActivo = (m: Modulo) => modulosActivos()[m];

/** La ruta (o todo el controlador) solo existe si el módulo está encendido. */
export const RequiereModulo = (m: Modulo) => SetMetadata(MODULO, m);

@Injectable()
export class ModuloGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const m = this.reflector.getAllAndOverride<Modulo | undefined>(MODULO, [ctx.getHandler(), ctx.getClass()]);
    if (m && !moduloActivo(m)) throw new NotFoundException('Esta sección no está disponible por ahora');
    return true;
  }
}
