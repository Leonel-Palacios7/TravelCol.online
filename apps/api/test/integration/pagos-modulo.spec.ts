import { createProvider, createService, createTestApp, createUser, login, paidBooking, TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createTestApp(); });
afterAll(async () => ctx.close());

describe('Módulo Pagos (/dashboards/movements)', () => {
  it('cada rol ve solo sus movimientos, con totales y filtros por municipio, estado y tipo', async () => {
    const { user: provUser, provider } = await createProvider(ctx.prisma);
    const { slot, service } = await createService(ctx.prisma, provider.id);
    const tourist = await createUser(ctx.prisma);
    const other = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const tC = await login(ctx.app, tourist.email);
    const { amount } = await paidBooking(ctx, tC, slot.id, 2);
    const dest = await ctx.prisma.destination.findUniqueOrThrow({ where: { id: service.destinationId } });

    // Viajero: ve su pago aprobado y su municipio.
    const mine = await tC.get('/dashboards/movements');
    expect(mine.status).toBe(200);
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0]).toMatchObject({ kind: 'EXPERIENCIA', state: 'APROBADO', amountCop: amount / 100, destination: { slug: dest.slug } });
    expect(mine.body.totals.aprobadoCop).toBe(amount / 100);
    expect(mine.body.porMunicipio[0]).toMatchObject({ slug: dest.slug, count: 1 });
    // Filtros: otro municipio, otro estado u otro tipo → vacío.
    expect((await tC.get('/dashboards/movements?municipio=no-existe')).body.items).toHaveLength(0);
    expect((await tC.get('/dashboards/movements?estado=PENDIENTE')).body.items).toHaveLength(0);
    expect((await tC.get('/dashboards/movements?tipo=HOSPEDAJE')).body.items).toHaveLength(0);
    expect((await tC.get(`/dashboards/movements?municipio=${dest.slug}&tipo=EXPERIENCIA&estado=APROBADO`)).body.items).toHaveLength(1);
    expect((await tC.get('/dashboards/movements?estado=OTRO')).status).toBe(400);

    // Otro viajero no ve nada ajeno.
    const oC = await login(ctx.app, other.email);
    expect((await oC.get('/dashboards/movements')).body.items).toHaveLength(0);

    // Proveedor: ve la venta en su vista de ventas.
    const pC = await login(ctx.app, provUser.email);
    const ventas = await pC.get('/dashboards/movements?vista=ventas');
    expect(ventas.status).toBe(200);
    expect(ventas.body.items).toHaveLength(1);

    // Administración: ve todo.
    const aC = await login(ctx.app, admin.email);
    const all = await aC.get(`/dashboards/movements?q=${encodeURIComponent(mine.body.items[0].code)}`);
    expect(all.status).toBe(200);
    expect(all.body.items).toHaveLength(1);
  });
});
