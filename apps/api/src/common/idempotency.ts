import {
  BadRequestException,
  CallHandler,
  ConflictException,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
  SetMetadata,
  UnprocessableEntityException,
  applyDecorators,
  UseInterceptors,
} from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import type { Response } from 'express';
import { from, lastValueFrom, type Observable } from 'rxjs';
import { Prisma } from '../generated/prisma/client';
import type { AppRequest } from './auth.decorators';
import { sha256 } from './crypto';
import { PrismaService } from './prisma.service';

export const IDEMPOTENCY_HEADER = 'idempotency-key';
const KEY_FORMAT = /^[A-Za-z0-9_\-:.]{8,128}$/;
/** Tiempo durante el cual se reconoce una clave (luego el worker la purga). */
export const IDEMPOTENCY_TTL_MS = 24 * 3_600_000;

/**
 * Encabezado `Idempotency-Key` (borrador IETF httpapi-idempotency-key-header) para POST que crean
 * recursos o dinero: reservas e intentos de pago. Si la red falla y el cliente reintenta con la
 * misma clave, recibe la MISMA respuesta en vez de crear una segunda reserva o un segundo pago.
 *
 * - Clave por usuario; la misma clave con otro cuerpo o ruta → 422.
 * - Petición original aún en curso → 409 (el cliente debe esperar y reintentar).
 * - Se guardan respuestas 2xx y 4xx; un 5xx libera la clave para poder reintentar.
 * - El encabezado es opcional: sin él, el endpoint funciona como siempre.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<AppRequest>();
    const res = ctx.switchToHttp().getResponse<Response>();
    const key = req.header(IDEMPOTENCY_HEADER);
    if (!key || !req.user) return next.handle();
    if (!KEY_FORMAT.test(key)) {
      throw new BadRequestException('Idempotency-Key debe tener entre 8 y 128 caracteres (letras, números, - _ : .)');
    }
    return from(this.handle(req, res, key, next));
  }

  private async handle(req: AppRequest, res: Response, key: string, next: CallHandler): Promise<unknown> {
    const userId = req.user!.id;
    const requestHash = sha256(`${req.method} ${req.originalUrl.split('?')[0]} ${JSON.stringify(req.body ?? {})}`);
    let recordId: string;
    try {
      recordId = (await this.prisma.idempotencyRecord.create({ data: { userId, key, requestHash }, select: { id: true } })).id;
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e;
      const prev = await this.prisma.idempotencyRecord.findUniqueOrThrow({ where: { userId_key: { userId, key } } });
      if (prev.createdAt.getTime() < Date.now() - IDEMPOTENCY_TTL_MS) {
        // Clave vencida que aún no se purgó: se reemplaza.
        await this.prisma.idempotencyRecord.delete({ where: { id: prev.id } });
        return this.handle(req, res, key, next);
      }
      if (prev.requestHash !== requestHash) {
        throw new UnprocessableEntityException('Esta Idempotency-Key ya se usó con otra petición. Genera una clave nueva.');
      }
      if (!prev.completedAt) throw new ConflictException('La petición original con esta Idempotency-Key aún se está procesando.');
      res.setHeader('Idempotent-Replayed', 'true');
      if (prev.statusCode && prev.statusCode >= 400) {
        throw new HttpException(prev.responseBody as Record<string, unknown>, prev.statusCode);
      }
      res.status(prev.statusCode ?? 200);
      return prev.responseBody;
    }

    try {
      const body = await lastValueFrom(next.handle(), { defaultValue: undefined });
      await this.prisma.idempotencyRecord.update({
        where: { id: recordId },
        data: { statusCode: res.statusCode, responseBody: (body ?? null) as Prisma.InputJsonValue, completedAt: new Date() },
      });
      return body;
    } catch (err) {
      if (err instanceof HttpException && err.getStatus() < 500) {
        const r = err.getResponse();
        await this.prisma.idempotencyRecord.update({
          where: { id: recordId },
          data: { statusCode: err.getStatus(), responseBody: (typeof r === 'string' ? { message: r } : r) as Prisma.InputJsonValue, completedAt: new Date() },
        });
      } else {
        await this.prisma.idempotencyRecord.delete({ where: { id: recordId } }).catch(() => undefined);
      }
      throw err;
    }
  }
}

/** Marca un POST como idempotente con el encabezado Idempotency-Key (opcional para el cliente). */
export const Idempotent = () =>
  applyDecorators(
    SetMetadata('idempotent', true),
    UseInterceptors(IdempotencyInterceptor),
    ApiHeader({
      name: 'Idempotency-Key',
      required: false,
      description: 'Clave única por intento lógico (p. ej. UUID v4). Reintentar con la misma clave devuelve la misma respuesta.',
    }),
  );

