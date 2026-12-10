import { createPrismaClient } from '../src/common/prisma-client.factory';
import { seedDemoEventos } from './seed-eventos';

const prisma = createPrismaClient();
seedDemoEventos(prisma)
  .then((n) => console.log(`Eventos de demostración: ${n}`))
  .finally(() => prisma.$disconnect());
