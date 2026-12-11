import { BusinessesService } from '../../src/modules/businesses/businesses.service';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };
let destacadoId: string;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'panaderias' }, create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'bread' }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'gratis' },
    create: { slug: 'gratis', name: 'Gratis', description: 'Prueba', priceCop: 0, maxPhotos: 3, statsEnabled: false, linksEnabled: false },
    update: {},
  });
  const destacado = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'destacado' },
    create: { slug: 'destacado', name: 'Destacado', description: 'Prueba', priceCop: 29_900, maxPhotos: 15, statsEnabled: true, isFeatured: true },
    update: {},
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: gratis.id };
  destacadoId = destacado.id;
});
afterAll(async () => ctx.close());

const body = (name: string) => ({
  ...refs, name, description: 'Pan francés, almojábanas y pandeyucas recién horneados cada mañana.',
  address: 'Calle 3 # 2-10, Villeta', phone: '310 555 7777', website: 'https://instagram.com/panaderia', acceptTerms: true,
});

describe('Plan Gratis, mejora de plan y estadísticas', () => {
  it('Gratis se publica al aprobarlo sin cuota, oculta el enlace y no tiene estadísticas', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);
    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`));
    expect(created.status).toBe(201);
    const id: string = created.body.id;
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(b.status).toBe('ACTIVE');
    expect(b.invoices).toHaveLength(0);
    expect(b.paidThrough).toBeNull();

    const anon = await new Client(ctx.app).init();
    const pub = await anon.get(`/businesses/${created.body.slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.website).toBeNull();

    // La facturación nunca le emite cuotas.
    const svc = ctx.app.get(BusinessesService);
    await svc.runBilling(new Date(Date.now() + 400 * 86_400_000));
    expect(await ctx.prisma.businessInvoice.count({ where: { businessId: id } })).toBe(0);

    // Visitas: se cuentan, pero el plan Gratis no ve estadísticas.
    expect((await anon.post(`/businesses/${created.body.slug}/track`, { kind: 'view' })).status).toBe(200);
    expect((await anon.post(`/businesses/${created.body.slug}/track`, { kind: 'whatsapp' })).status).toBe(200);
    expect((await anon.post(`/businesses/${created.body.slug}/track`, { kind: 'otro' })).status).toBe(400);
    expect((await ownerC.get(`/me/businesses/${id}/stats`)).status).toBe(403);

    // Mejora a Destacado: cuota de mejora; el plan cambia solo al pagarla.
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: destacadoId })).status).toBe(200);
    const tras = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(tras.planId).toBe(refs.planId);
    expect(tras.status).toBe('ACTIVE');
    expect(tras.invoices).toHaveLength(1);
    expect(tras.invoices[0]!.amountCop).toBe(29_900);
    expect((await adminC.post(`/admin/business-invoices/${tras.invoices[0]!.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-G1' })).status).toBe(200);
    const mejorado = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(mejorado.planId).toBe(destacadoId);
    const stats = await ownerC.get(`/me/businesses/${id}/stats`);
    expect(stats.status).toBe(200);
    expect(stats.body.totals).toMatchObject({ views: 1, whatsapp: 1 });
    expect(stats.body.daily).toHaveLength(30);
    // Resultados del negocio: un favorito de hoy cuenta en el periodo actual.
    const fan = await createUser(ctx.prisma);
    await ctx.prisma.businessFavorite.create({ data: { userId: fan.id, businessId: id } });
    const semana = await ownerC.get(`/me/businesses/${id}/stats?dias=7`);
    expect(semana.status).toBe(200);
    expect(semana.body.days).toBe(7);
    expect(semana.body.daily).toHaveLength(7);
    expect(semana.body.business).toMatchObject({ current: { bookings: 0, revenueCop: 0, favorites: 1, reviews: 0 }, previous: { favorites: 0 }, rating: null, reviewCount: 0 });
    // Un periodo no permitido vuelve a 30 días.
    expect((await ownerC.get(`/me/businesses/${id}/stats?dias=365`)).body.days).toBe(30);
    expect((await anon.get(`/businesses/${created.body.slug}`)).body.website).toBe('https://instagram.com/panaderia');

    // Volver a Gratis: sigue publicado y no se le cobra.
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: refs.planId })).status).toBe(200);
    await svc.runBilling(new Date(Date.now() + 400 * 86_400_000));
    const final = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: { where: { status: { in: ['PENDING', 'OVERDUE'] } } } } });
    expect(final.status).toBe('ACTIVE');
    expect(final.invoices).toHaveLength(0);
  });

  it('una mejora sin pagar se anula y el negocio sigue en Gratis', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);
    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`));
    const id: string = created.body.id;
    await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    await ownerC.patch(`/me/businesses/${id}`, { planId: destacadoId });
    await ctx.app.get(BusinessesService).runBilling(new Date(Date.now() + 40 * 86_400_000));
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(b.status).toBe('ACTIVE');
    expect(b.planId).toBe(refs.planId);
    expect(b.invoices.every((i) => i.status === 'VOID')).toBe(true);
  });
});
