import { JobsService } from '../../src/modules/jobs/jobs.service';
import { resetEnvCache } from '../../src/config/env';
import { Client, createTestApp, TestCtx } from './helpers';

/** Infraestructura para varias instancias: candado de tareas y limitador compartido. */
describe('Varias instancias', () => {
  it('dos workers no ejecutan la misma tarea a la vez (candado consultivo de PostgreSQL)', async () => {
    const a = await createTestApp();
    const b = await createTestApp();
    process.env.JOBS_ENABLED = 'true';
    resetEnvCache();
    try {
      let ejecuciones = 0;
      const tarea = async () => {
        ejecuciones++;
        await new Promise((r) => setTimeout(r, 400));
        return 0;
      };
      const once = (ctx: TestCtx) =>
        (ctx.app.get(JobsService) as unknown as { once: (n: string, f: () => Promise<number>) => Promise<void> }).once('prueba-candado', tarea);
      await Promise.all([once(a), once(b)]);
      expect(ejecuciones).toBe(1);
      // Liberado el candado, la siguiente ronda sí se ejecuta.
      await once(a);
      expect(ejecuciones).toBe(2);
    } finally {
      process.env.JOBS_ENABLED = 'false';
      resetEnvCache();
      await a.close();
      await b.close();
    }
  });

  const conRedis = process.env.TEST_REDIS_URL ? it : it.skip;
  conRedis('el límite de peticiones se comparte entre instancias vía Valkey/Redis', async () => {
    const prev = { url: process.env.REDIS_URL, limit: process.env.THROTTLE_LIMIT };
    process.env.REDIS_URL = process.env.TEST_REDIS_URL;
    process.env.THROTTLE_LIMIT = '3';
    resetEnvCache();
    const a = await createTestApp();
    const b = await createTestApp();
    try {
      // Misma IP de origen (127.0.0.1) contra dos instancias distintas: comparten el contador.
      const ca = new Client(a.app);
      const cb = new Client(b.app);
      const estados: number[] = [];
      for (const c of [ca, cb, ca, cb, ca]) estados.push((await c.get('/categories')).status);
      expect(estados).toEqual([200, 200, 200, 429, 429]);
    } finally {
      process.env.REDIS_URL = prev.url;
      process.env.THROTTLE_LIMIT = prev.limit;
      if (prev.url === undefined) delete process.env.REDIS_URL;
      resetEnvCache();
      await a.close();
      await b.close();
    }
  });
});
