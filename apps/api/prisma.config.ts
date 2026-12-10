// Configuración de Prisma 7: ubicación del esquema, migraciones, semilla y URL de la base.
// Prisma 7 ya no carga .env por su cuenta; dotenv lo hace aquí (en producción las variables
// llegan del entorno y no hay archivo .env).
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node --transpile-only prisma/seed.ts',
  },
  datasource: {
    // process.env en vez de env(): `prisma generate` (build, CI, Docker) no necesita base de datos.
    // migrate/seed fallan con un error claro si falta DATABASE_URL.
    url: process.env.DATABASE_URL ?? '',
  },
});
