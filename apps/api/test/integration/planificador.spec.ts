import request from 'supertest';
import { baseCatalog, createProvider, createService, createTestApp, createUser, login, TestCtx } from './helpers';

/** Planificador de viaje: privado por usuario, títulos de fichas desde la base y orden por días. */
let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
  await baseCatalog(ctx.prisma);
});
afterAll(() => ctx.close());

describe('Planificador de viaje', () => {
  it('crea un plan, agrega paradas por día, reordena y lo protege de otros usuarios', async () => {
    const yo = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const { provider } = await createProvider(ctx.prisma);
    const { service } = await createService(ctx.prisma, provider.id);
    const borrador = (await createService(ctx.prisma, provider.id, { status: 'DRAFT' })).service;

    expect((await request(ctx.app.getHttpServer()).get('/api/v1/me/trips')).status).toBe(401);

    const creado = await yo.post('/me/trips', { title: 'Puente festivo en Villeta', destination: 'villeta', startDate: '2027-01-08', days: 3 });
    expect(creado.status).toBe(201);
    const id = creado.body.id as string;
    expect(creado.body).toMatchObject({ days: 3, startDate: '2027-01-08', destinationSlug: 'villeta', items: [] });
    expect((await yo.post('/me/trips', { title: 'Mal', destination: 'no-existe', days: 2 })).status).toBe(400);

    // Ficha: el título lo pone el servidor (el que manda el cliente se ignora). Borradores no.
    const ficha = await yo.post(`/me/trips/${id}/items`, { kind: 'EXPERIENCE', ref: service.slug, day: 1, time: '08:00' });
    expect(ficha.status).toBe(201);
    expect(ficha.body.items[0]).toMatchObject({ kind: 'EXPERIENCE', refSlug: service.slug, title: service.title, time: '08:00', day: 1, position: 0 });
    expect((await yo.post(`/me/trips/${id}/items`, { kind: 'EXPERIENCE', ref: borrador.slug, day: 1 })).status).toBe(404);
    expect((await yo.post(`/me/trips/${id}/items`, { kind: 'EXPERIENCE', day: 1 })).status).toBe(400);
    expect((await yo.post(`/me/trips/${id}/items`, { kind: 'NOTE', title: 'Fuera de rango', day: 4 })).status).toBe(400);

    await yo.post(`/me/trips/${id}/items`, { kind: 'SITE', title: 'Salto de los Micos', day: 1 });
    const nota = await yo.post(`/me/trips/${id}/items`, { kind: 'NOTE', title: 'Almuerzo en la plaza', day: 3, note: 'Llevar efectivo' });
    const [primera, segunda] = nota.body.items.filter((i: { day: number }) => i.day === 1);
    expect(segunda.title).toBe('Salto de los Micos');

    // Subir la segunda parada del día 1.
    const sub = await yo.patch(`/me/trips/${id}/items/${segunda.id}`, { move: 'up' });
    expect(sub.body.items.filter((i: { day: number }) => i.day === 1).map((i: { id: string }) => i.id)).toEqual([segunda.id, primera.id]);

    // Reducir a 2 días: la parada del día 3 pasa al final del día 2.
    const corto = await yo.patch(`/me/trips/${id}`, { days: 2, notes: 'Salir temprano' });
    expect(corto.body.days).toBe(2);
    expect(corto.body.items.find((i: { title: string }) => i.title === 'Almuerzo en la plaza').day).toBe(2);

    // Otro usuario no ve ni toca el plan.
    expect((await otro.get(`/me/trips/${id}`)).status).toBe(404);
    expect((await otro.patch(`/me/trips/${id}/items/${primera.id}`, { day: 2 })).status).toBe(404);
    expect((await otro.delete(`/me/trips/${id}`)).status).toBe(404);
    expect((await otro.get('/me/trips')).body).toHaveLength(0);

    const lista = await yo.get('/me/trips');
    expect(lista.body).toEqual([expect.objectContaining({ id, itemCount: 3 })]);

    expect((await yo.delete(`/me/trips/${id}/items/${primera.id}`)).body.items).toHaveLength(2);
    expect((await yo.delete(`/me/trips/${id}`)).status).toBe(200);
    expect(await ctx.prisma.tripPlanItem.count({ where: { planId: id } })).toBe(0);
  });
});
