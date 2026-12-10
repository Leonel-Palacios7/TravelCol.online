import { createProvider, createService, createTestApp, createUser, login, paidBooking, TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createTestApp(); });
afterAll(async () => ctx.close());

describe('Módulo Pagos unificado', () => {
  it('cada rol ve solo sus pagos, con filtros por municipio y tipo', async () => {
    const { user: provUser, provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id);
    const tourist = await createUser(ctx.prisma);
    const touristC = await login(ctx.app, tourist.email);
    const paid = await paidBooking(ctx, touristC, slot.id, 2);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const adminC = await login(ctx.app, admin.email);
    const provC = await login(ctx.app, provUser.email);
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);

    const mios = await touristC.get('/dashboards/payments?vista=viajero');
    expect(mios.status).toBe(200);
    expect(mios.body.items.map((i: { code: string }) => i.code)).toHaveLength(1);
    expect(mios.body.items[0]).toMatchObject({ kind: 'EXPERIENCIA', estado: 'APROBADO', municipio: { slug: 'villeta' } });
    expect(mios.body.totalCop).toBe(paid.amount / 100);

    // Otro viajero no ve pagos ajenos; un viajero no puede pedir la vista de administración ni de proveedor.
    expect((await otro.get('/dashboards/payments?vista=viajero')).body.total).toBe(0);
    expect((await touristC.get('/dashboards/payments?vista=admin')).status).toBe(403);
    expect((await touristC.get('/dashboards/payments?vista=proveedor')).status).toBe(403);

    const prov = await provC.get('/dashboards/payments?vista=proveedor');
    expect(prov.body.total).toBe(1);
    expect(prov.body.porMunicipio[0]).toMatchObject({ slug: 'villeta', count: 1 });

    const adm = await adminC.get('/dashboards/payments?vista=admin&municipio=villeta&tipo=EXPERIENCIA');
    expect(adm.status).toBe(200);
    expect(adm.body.items.some((i: { code: string }) => i.code === mios.body.items[0].code)).toBe(true);
    expect((await adminC.get('/dashboards/payments?vista=admin&municipio=no-existe')).body.total).toBe(0);
    expect((await adminC.get('/dashboards/payments?vista=admin&tipo=OTRO')).status).toBe(400);
  });
});
