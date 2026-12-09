import { baseCatalog, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Ley 2068 de 2020, art. 38: sin RNT no se anuncian ni se venden hospedajes. */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'hoteles-y-hospedajes' },
    create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true },
    update: { supportsLodging: true },
  });
  const plan = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'destacado' },
    create: { slug: 'destacado', name: 'Destacado', description: 'Prueba', priceCop: 79_900, isFeatured: true },
    update: {},
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

const body = (extra: object = {}) => ({
  ...refs,
  name: `Hotel ${uniq()}`,
  description: 'Hotel campestre con piscina, zonas verdes y desayuno incluido para toda la familia.',
  address: 'Vereda El Rosario, Villeta',
  phone: '310 555 1234',
  acceptTerms: true,
  ...extra,
});

describe('RNT obligatorio para hoteles y hospedajes', () => {
  it('no deja registrar un hotel sin RNT y lo exige con formato numérico', async () => {
    const owner = await createUser(ctx.prisma);
    const c = await login(ctx.app, owner.email);
    const sin = await c.post('/me/businesses', body());
    expect(sin.status).toBe(400);
    expect(sin.body.detail).toMatch(/RNT/);
    expect((await c.post('/me/businesses', body({ rntNumber: '12' }))).status).toBe(400);
    const ok = await c.post('/me/businesses', body({ rntNumber: '98 765' }));
    expect(ok.status).toBe(201);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id: ok.body.id } });
    expect(b.rntNumber).toBe('98765');
    expect(b.rntVerifiedAt).toBeNull();
  });

  it('sin RNT verificado no muestra habitaciones; al verificar el certificado se habilitan', async () => {
    const owner = await createUser(ctx.prisma);
    const b = await ctx.prisma.business.create({
      data: {
        ...refs, ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`,
        description: 'Hotel de prueba con piscina y zonas verdes.', address: 'Vereda 1', phone: '+573105551234',
        status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000), rntNumber: '55555',
      },
    });
    const anon = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await anon.get(`/businesses/${b.slug}/rooms`)).status).toBe(404);
    const pub = await anon.get(`/businesses/${b.slug}`);
    expect(pub.body.lodgingEnabled).toBe(false);
    expect(pub.body.rnt).toBeNull();

    await ctx.prisma.business.update({ where: { id: b.id }, data: { rntVerifiedAt: new Date() } });
    expect((await anon.get(`/businesses/${b.slug}/rooms`)).status).toBe(200);
    const pub2 = await anon.get(`/businesses/${b.slug}`);
    expect(pub2.body.lodgingEnabled).toBe(true);
    expect(pub2.body.rnt).toBe('55555');

    // Si el dueño cambia el número, vuelve a quedar pendiente de verificación.
    const oc = await login(ctx.app, owner.email);
    const upd = await oc.patch(`/me/businesses/${b.id}`, { rntNumber: '66666' });
    expect(upd.status).toBe(200);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: b.id } })).rntVerifiedAt).toBeNull();
  });

  it('la administración no puede aprobar un hotel sin RNT', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const b = await ctx.prisma.business.create({
      data: {
        ...refs, ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`,
        description: 'Hotel de prueba con piscina y zonas verdes.', address: 'Vereda 1', phone: '+573105551234',
      },
    });
    const ac = await login(ctx.app, admin.email);
    const r = await ac.post(`/admin/businesses/${b.id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    expect(r.status).toBe(409);
    expect(r.body.detail).toMatch(/RNT/);
  });
});
