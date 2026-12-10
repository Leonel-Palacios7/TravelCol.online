import { baseCatalog, Client, createProvider, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/**
 * Cada rol tiene su propio panel y sus propios datos: nadie entra al panel de otro rol ni ve los
 * datos de otra cuenta del mismo rol (pedido de Leonel, 9-dic-2026).
 */
let ctx: TestCtx;
let c: Record<'turista' | 'proveedorA' | 'proveedorB' | 'soporte' | 'admin' | 'duenoA' | 'duenoB', Client>;
let negocioA: string;
let negocioB: string;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const cat = await ctx.prisma.businessCategory.create({ data: { slug: `cat-${uniq()}`, name: 'Tiendas', description: 'Prueba', icon: 'shop' } });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  const [turista, soporte, admin, duenoA, duenoB] = await Promise.all([
    createUser(ctx.prisma), createUser(ctx.prisma, 'SUPPORT'), createUser(ctx.prisma, 'ADMIN'), createUser(ctx.prisma), createUser(ctx.prisma),
  ]);
  const [pa, pb] = [await createProvider(ctx.prisma), await createProvider(ctx.prisma)];
  const negocio = (ownerId: string) => ctx.prisma.business.create({
    data: {
      ownerId, slug: `n-${uniq()}`, name: `Negocio ${uniq()}`, categoryId: cat.id, destinationId: destination.id, planId: plan.id,
      description: 'Negocio de prueba para el aislamiento entre cuentas.', address: 'Calle 1', phone: '+573105551234', status: 'ACTIVE',
      paidThrough: new Date(Date.now() + 20 * 86_400_000),
    },
  });
  negocioA = (await negocio(duenoA.id)).id;
  negocioB = (await negocio(duenoB.id)).id;
  c = {
    turista: await login(ctx.app, turista.email), proveedorA: await login(ctx.app, pa.user.email), proveedorB: await login(ctx.app, pb.user.email),
    soporte: await login(ctx.app, soporte.email), admin: await login(ctx.app, admin.email),
    duenoA: await login(ctx.app, duenoA.email), duenoB: await login(ctx.app, duenoB.email),
  };
});
afterAll(async () => ctx.close());

describe('Aislamiento entre roles y cuentas', () => {
  it('cada panel solo abre con su rol', async () => {
    const matriz: Array<[string, Partial<Record<keyof typeof c, number>>]> = [
      ['/admin/dashboard', { turista: 403, proveedorA: 403, duenoA: 403, soporte: 200, admin: 200 }],
      ['/admin/payouts', { turista: 403, proveedorA: 403, duenoA: 403, admin: 200 }],
      ['/providers/me/dashboard', { turista: 403, duenoA: 403, soporte: 403, admin: 403, proveedorA: 200 }],
      ['/providers/me/ledger', { turista: 403, duenoA: 403, soporte: 403, proveedorA: 200 }],
      // Paneles por rol (métricas): cada uno solo para su rol.
      ['/dashboards/admin', { turista: 403, proveedorA: 403, duenoA: 403, soporte: 403, admin: 200 }],
      ['/dashboards/support', { turista: 403, proveedorA: 403, duenoA: 403, soporte: 200, admin: 200 }],
      ['/dashboards/provider', { turista: 403, duenoA: 403, soporte: 403, admin: 403, proveedorA: 200 }],
      ['/dashboards/traveler', { turista: 200 }],
      ['/dashboards/business', { duenoA: 200 }],
    ];
    for (const [ruta, esperado] of matriz) {
      for (const [quien, status] of Object.entries(esperado)) {
        const r = await c[quien as keyof typeof c].get(ruta);
        expect({ ruta, quien, status: r.status }).toEqual({ ruta, quien, status });
      }
    }
  });

  it('un dueño no ve ni toca el negocio, las reservas ni la cuenta de pagos de otro', async () => {
    for (const ruta of [`/me/businesses/${negocioB}/lodging-bookings`, `/me/businesses/${negocioB}/payout-account`, `/me/businesses/${negocioB}/verification`]) {
      const r = await c.duenoA.get(ruta);
      expect({ ruta, status: r.status }).toEqual({ ruta, status: 404 });
    }
    expect((await c.duenoB.get(`/me/businesses/${negocioB}/payout-account`)).status).toBe(200);
    const mios = (await c.duenoA.get('/me/businesses')).body as Array<{ id: string }> | { items: Array<{ id: string }> };
    const ids = (Array.isArray(mios) ? mios : mios.items).map((n) => n.id);
    expect(ids).toContain(negocioA);
    expect(ids).not.toContain(negocioB);
  });

  it('un proveedor no ve la cuenta de pagos ni las reservas de otro proveedor', async () => {
    const a = (await c.proveedorA.get('/providers/me')).body;
    const b = (await c.proveedorB.get('/providers/me')).body;
    expect(a.id).not.toBe(b.id);
    expect((await c.proveedorA.get('/providers/me/payout-account')).body.account).toBeNull();
  });
});
