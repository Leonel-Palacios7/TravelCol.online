import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Opciones del pool de `pg` para el adaptador de Prisma 7.
 * Prisma 6 cortaba la espera de conexión a los 5 s; `pg` espera indefinidamente por defecto,
 * así que se fija el mismo límite. DATABASE_POOL_MAX permite ajustar el tamaño por instancia.
 */
export function prismaAdapter(connectionString: string) {
  return new PrismaPg({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });
}

/** Cliente para scripts, semilla y pruebas (fuera del contenedor de NestJS). */
export function createPrismaClient(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('Falta DATABASE_URL en el entorno.');
  return new PrismaClient({ adapter: prismaAdapter(connectionString) });
}
