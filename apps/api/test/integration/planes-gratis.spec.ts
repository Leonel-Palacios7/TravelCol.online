import { baseCatalog, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string };
let gratisId: string;
let destacadoId: string;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'panaderias' },
    create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'croissant' },
    update: {},
  });
  // La migración crea el plan Gratis (precio 0).
  gratisId = (await ctx.prisma.subscriptionPlan.findUniqueOrThrow({ where: { slug: 'gratis' } })).id;
  destacadoId = (await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'destacado-prueba-gratis' },
    create: { slug: 'destacado-prueba-gratis', name: 'Destacado', description: 'Prueba', priceCop: 29_900, isFeatured: true },
    update: {},
  })).id;
  refs = { categoryId: category.id, destinationId: destination.id };
});
afterAll(async () => ctx.close());

const body = (name: string, planId: string) => ({
  ...refs,
  planId,
  name,
  description: 'Pan de yuca, almojábanas y tamales recién hechos todos los días del año.',
  address: 'Carrera 4 # 3-10, Sasaima',
  phone: '310 555 1234',
  acceptTerms: true,
});

describe('Plan Gratis, mejora y regreso al plan Gratis', () => {
  it('se publica al aprobarse sin cuotas; al mejorar paga y cambia de plan; al volver a Gratis se anulan las cuotas', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);

    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`, gratisId));
    expect(created.status).toBe(201);
    const id: string = created.body.id;
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);

    let b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(b.status).toBe('ACTIVE');
    expect(b.paidThrough).toBeNull();
    expect(await ctx.prisma.businessInvoice.count({ where: { businessId: id } })).toBe(0);

    // Mejora a Destacado: sigue en Gratis hasta pagar la cuota que se emite de inmediato.
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: destacadoId })).status).toBe(200);
    b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(b.planId).toBe(gratisId);
    expect(b.status).toBe('ACTIVE');
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });
    expect(inv.planId).toBe(destacadoId);
    expect(inv.amountCop).toBe(29_900);

    expect((await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TR-1' })).status).toBe(200);
    b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(b.planId).toBe(destacadoId);
    expect(b.paidThrough).not.toBeNull();

    // Regreso a Gratis: las cuotas abiertas se anulan y sigue publicado.
    await ctx.prisma.businessInvoice.create({
      data: { code: `NG-${uniq().slice(0, 8).toUpperCase()}`, businessId: id, planId: destacadoId, amountCop: 29_900, months: 1, periodStart: b.paidThrough!, periodEnd: new Date(b.paidThrough!.getTime() + 30 * 86_400_000), dueAt: b.paidThrough! },
    });
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: gratisId })).status).toBe(200);
    b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(b.planId).toBe(gratisId);
    expect(b.status).toBe('ACTIVE');
    expect(await ctx.prisma.businessInvoice.count({ where: { businessId: id, status: { in: ['PENDING', 'OVERDUE'] } } })).toBe(0);
  });
});
