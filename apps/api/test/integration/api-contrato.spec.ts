import { randomUUID } from 'node:crypto';
import { bookingBody, createProvider, createService, createTestApp, createUser, login, TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

async function turistaConCupo(capacity = 10) {
  const { provider } = await createProvider(ctx.prisma);
  const { slot } = await createService(ctx.prisma, provider.id, { capacity });
  const tourist = await createUser(ctx.prisma, 'TOURIST');
  return { slot, c: await login(ctx.app, tourist.email) };
}

describe('Idempotency-Key', () => {
  it('reintentar la creación de una reserva con la misma clave no duplica la reserva ni el cupo', async () => {
    const { slot, c } = await turistaConCupo();
    const key = randomUUID();
    const a = await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 2));
    const b = await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 2));
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(b.headers['idempotent-replayed']).toBe('true');
    expect(b.body.id).toBe(a.body.id);
    const cupo = await ctx.prisma.serviceAvailability.findUniqueOrThrow({ where: { id: slot.id } });
    expect(cupo.reservedCount).toBe(2);
  });

  it('la misma clave con otro cuerpo se rechaza (422) y una clave mal formada da 400', async () => {
    const { slot, c } = await turistaConCupo();
    const key = randomUUID();
    await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 1));
    const otra = await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 3));
    expect(otra.status).toBe(422);
    const mala = await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', 'corta').send(bookingBody(slot.id, 1));
    expect(mala.status).toBe(400);
  });

  it('las claves son por usuario: otro usuario con la misma clave crea su propia reserva', async () => {
    const { slot, c } = await turistaConCupo();
    const otro = await login(ctx.app, (await createUser(ctx.prisma, 'TOURIST')).email);
    const key = randomUUID();
    const a = await c.agent.post('/api/v1/bookings').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 1));
    const b = await otro.agent.post('/api/v1/bookings').set('X-CSRF-Token', otro.csrf).set('Idempotency-Key', key).send(bookingBody(slot.id, 1));
    expect(b.status).toBe(201);
    expect(b.body.id).not.toBe(a.body.id);
  });
});

describe('Errores en formato RFC 9457 (Problem Details)', () => {
  it('responde application/problem+json con type, title, status, detail e instance', async () => {
    const c = await login(ctx.app, (await createUser(ctx.prisma, 'TOURIST')).email);
    const res = await c.get('/admin/dashboard');
    expect(res.status).toBe(403);
    expect(res.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(res.body).toMatchObject({ type: 'about:blank', title: 'Forbidden', status: 403, instance: '/api/v1/admin/dashboard' });
    expect(typeof res.body.detail).toBe('string');
    // Compatibilidad con clientes existentes.
    expect(res.body.message).toBe(res.body.detail);
    expect(res.body.statusCode).toBe(403);
  });
});
