import { todayInBogota, addDays } from '@travelcol/contracts';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Convenios con alcaldías: licencia con informe privado y patrocinio visible en la guía. */
let ctx: TestCtx;

beforeAll(async () => {
  ctx = await createTestApp();
  await baseCatalog(ctx.prisma);
});
afterAll(async () => ctx.close());

describe('Convenios con alcaldías', () => {
  it('licencia: genera un informe privado con cifras agregadas; al cancelarla el enlace deja de servir', async () => {
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const anon = await new Client(ctx.app).init();
    const hoy = todayInBogota();
    const r = await admin.post('/admin/convenios', { kind: 'LICENCIA', destination: 'villeta', entityName: 'Alcaldía de Villeta', contactEmail: 'turismo@example.org', startsAt: addDays(hoy, -1), endsAt: addDays(hoy, 364), valueCop: '' });
    expect(r.status).toBe(201);
    expect(r.body.reportToken).toMatch(/^[A-Za-z0-9_-]{32}$/);

    const inf = await anon.get(`/convenios/informe/${r.body.reportToken}?dias=30`);
    expect(inf.status).toBe(200);
    expect(inf.body).toMatchObject({ entidad: 'Alcaldía de Villeta', municipio: { slug: 'villeta' }, periodo: { dias: 30 } });
    expect(inf.body.visitas).toHaveLength(30);
    expect(Object.keys(inf.body.contactos)).toEqual(['whatsapp', 'llamadas', 'comoLlegar', 'web']);
    expect(JSON.stringify(inf.body)).not.toMatch(/@|email|phone/i);

    expect((await anon.get(`/convenios/informe/${'x'.repeat(32)}`)).status).toBe(404);
    expect((await admin.post(`/admin/convenios/${r.body.id}/cancel`, { reason: 'Fin del contrato' })).status).toBe(200);
    expect((await anon.get(`/convenios/informe/${r.body.reportToken}`)).status).toBe(404);
  });

  it('patrocinio: aparece en la guía mientras está vigente; solo ADMIN administra', async () => {
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const soporte = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    const anon = await new Client(ctx.app).init();
    const hoy = todayInBogota();
    const nombre = `Cooperativa ${uniq()}`;
    expect((await admin.post('/admin/convenios', { kind: 'PATROCINIO', destination: 'villeta', entityName: 'Cooperativa', startsAt: hoy, endsAt: addDays(hoy, 30) })).status).toBe(400);
    const r = await admin.post('/admin/convenios', { kind: 'PATROCINIO', destination: 'villeta', entityName: 'Cooperativa', sponsorName: nombre, sponsorUrl: 'https://example.org', startsAt: hoy, endsAt: addDays(hoy, 30) });
    expect(r.status).toBe(201);
    expect(r.body.reportToken).toBeNull();
    expect((await anon.get('/convenios/patrocinio/villeta')).body.map((p: { sponsorName: string }) => p.sponsorName)).toContain(nombre);
    expect((await soporte.get('/admin/convenios')).status).toBe(403);
    await admin.post(`/admin/convenios/${r.body.id}/cancel`, { reason: 'Prueba terminada' });
    expect((await anon.get('/convenios/patrocinio/villeta')).body.map((p: { sponsorName: string }) => p.sponsorName)).not.toContain(nombre);
  });
});
