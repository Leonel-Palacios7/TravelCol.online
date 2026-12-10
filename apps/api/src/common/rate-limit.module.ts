import { Global, Module, type OnModuleDestroy } from '@nestjs/common';
import { ThrottlerModule, type ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { env } from '../config/env';

/** Token del almacenamiento compartido del limitador (null = memoria del proceso). */
export const RATE_LIMIT_STORAGE = Symbol('RATE_LIMIT_STORAGE');

/**
 * Envoltorio administrado por Nest: crea el cliente de Valkey/Redis y lo cierra al apagar la API.
 * Con REDIS_URL definido, el límite de peticiones se comparte entre todas las instancias; sin él
 * (desarrollo y pruebas), cada proceso cuenta por su cuenta en memoria.
 */
class RedisStorageHolder implements OnModuleDestroy {
  readonly storage: ThrottlerStorageRedisService | null;
  constructor(url: string | undefined) {
    this.storage = url
      ? new ThrottlerStorageRedisService(url, {
          keyPrefix: 'tc:limite:',
          maxRetriesPerRequest: 2,
          connectTimeout: 5_000,
        })
      : null;
  }
  onModuleDestroy() {
    this.storage?.onModuleDestroy();
  }
}

@Global()
@Module({
  providers: [{ provide: RedisStorageHolder, useFactory: () => new RedisStorageHolder(env().REDIS_URL) }],
  exports: [RedisStorageHolder],
})
class RedisStorageModule {}

export const RateLimitModule = ThrottlerModule.forRootAsync({
  imports: [RedisStorageModule],
  inject: [RedisStorageHolder],
  useFactory: (holder: RedisStorageHolder) => ({
    throttlers: [{ name: 'default', ttl: env().THROTTLE_TTL_MS, limit: env().THROTTLE_LIMIT }],
    storage: (holder.storage ?? undefined) as ThrottlerStorage | undefined,
  }),
});
