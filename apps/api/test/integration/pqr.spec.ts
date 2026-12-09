import { Client, createTestApp, TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

describe('PQR: radicar y consultar el estado', () => {
  const pqr = {
    fullName: 'Ana Viajera',
    email: 'Ana.Viajera@example.com',
    type: 'PETICION',
    subject: 'Información de horarios',
    message: 'Quisiera saber los horarios de atención del punto de información turística.',
    acceptPrivacy: true,
  };

  it('radica, encola la confirmación y deja consultar el estado solo con radicado y correo', async () => {
    const c = await new Client(ctx.app).init();
    const r = await c.post('/support/tickets', pqr);
    expect(r.status).toBe(201);
    const radicado: string = r.body.radicado;
    expect(radicado).toMatch(/^PQR-/);
    expect(await ctx.prisma.emailOutbox.count({ where: { toEmail: 'ana.viajera@example.com', template: 'PQR_RECEIVED' } })).toBeGreaterThan(0);

    const ok = await c.post('/support/tickets/lookup', { radicado: radicado.toLowerCase(), email: 'ANA.VIAJERA@example.com' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ radicado, status: 'OPEN', subject: pqr.subject });
    expect(ok.body).not.toHaveProperty('email');
    expect(ok.body).not.toHaveProperty('message');

    // Correo distinto: mismo 404 que un radicado inexistente.
    const otro = await c.post('/support/tickets/lookup', { radicado, email: 'otra@example.com' });
    const nada = await c.post('/support/tickets/lookup', { radicado: 'PQR-ZZZZZZZZ', email: pqr.email });
    expect(otro.status).toBe(404);
    expect(nada.status).toBe(404);
    expect(otro.body.message).toBe(nada.body.message);
  });

  it('valida en español', async () => {
    const c = await new Client(ctx.app).init();
    const r = await c.post('/support/tickets', { ...pqr, subject: 'Hola', message: 'corto' });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).toMatch(/Escribe al menos/);
  });
});
