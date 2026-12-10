import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { env } from './config/env';

/**
 * Proceso worker: ejecuta solo las tareas programadas (expirar reservas, completar reservas,
 * despachar correos, purgar sesiones). No abre puerto HTTP.
 *
 * Separarlo de la API permite escalar la API a varias réplicas (con JOBS_ENABLED=false) sin
 * duplicar tareas, y reiniciar uno sin afectar al otro.
 */
async function main() {
  process.env.JOBS_ENABLED = 'true';
  env(); // valida configuración (fail-fast)
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app.get(Logger).log('Worker de tareas programadas iniciado');
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
