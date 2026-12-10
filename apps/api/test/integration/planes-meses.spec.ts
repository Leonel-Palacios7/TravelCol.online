import { baseCatalog, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'panaderias' },
    create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'croissant' },
    update: {},
  });
  const plan = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'destacado' },
    create: { slug: 'destacado', name: 'Destacado', description: 'Prueba', priceCop: 79_900, isFeatured: true },
    update: {},
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

const body = (name: string, billingMonths?: number) => ({
  ...refs,
  name,
  ...(billingMonths ? { billingMonths } : {}),
  description: 'Pan de yuca, almojábanas y tamales recién hechos todos los días del año.',
  address: 'Carrera 4 # 3-10, Sasaima',
  phone: '310 555 1234',
  acceptTerms: true,
});

const monthsBetween = (a: Date, b: Date) => (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());

describe('Planes por meses, regalo de bienvenida y ajustes de la administración', () => {
  it('cobra el plan × meses, regala 1 mes al primer negocio y 3 por prepagar un año y envía el correo de pago con la marca', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);

    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`, 12));
    expect(created.status).toBe(201);
    const id: string = created.body.id;
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id } })).billingMonths).toBe(12);

    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });
    expect(inv.months).toBe(12);
    // 1 mes de bienvenida + 3 de regalo por prepagar 12 meses.
    expect(inv.bonusMonths).toBe(4);
    expect(inv.amountCop).toBe(79_900 * 12);

    const paid = await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'PAYPAL', reference: 'CAP-123' });
    expect(paid.status).toBe(200);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(monthsBetween(inv.periodStart, b.paidThrough!)).toBe(16);

    const mail = await ctx.prisma.emailOutbox.findFirstOrThrow({ where: { toEmail: owner.email, template: 'BUSINESS_INVOICE_PAID' } });
    const payload = mail.payload as { html: string; text: string };
    expect(payload.html).toContain('#17403c');
    expect(payload.html).toContain('Regalo de bienvenida');
    expect(payload.text).toContain('12 meses');

    // Segundo negocio del mismo dueño: ya no recibe el regalo.
    const second = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`));
    await adminC.post(`/admin/businesses/${second.body.id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    const inv2 = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: second.body.id } });
    expect(inv2.months).toBe(1);
    expect(inv2.bonusMonths).toBe(0);
  });

  it('la administración suma y resta meses con motivo; el dueño no puede', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);
    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`));
    const id: string = created.body.id;
    // Antes de aprobar no se ajusta.
    expect((await adminC.post(`/admin/businesses/${id}/months`, { months: 2, reason: 'Cortesía de apertura' })).status).toBe(409);
    await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });
    await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'EFECTIVO', reference: 'RECIBO-77' });
    const before = (await ctx.prisma.business.findUniqueOrThrow({ where: { id } })).paidThrough!;

    expect((await ownerC.post(`/admin/businesses/${id}/months`, { months: 6, reason: 'Me lo regalo' })).status).toBe(403);
    expect((await adminC.post(`/admin/businesses/${id}/months`, { months: 0, reason: 'Nada' })).status).toBe(400);

    const plus = await adminC.post(`/admin/businesses/${id}/months`, { months: 3, reason: 'Cortesía por la feria del pueblo' });
    expect(plus.status).toBe(200);
    const minus = await adminC.post(`/admin/businesses/${id}/months`, { months: -1, reason: 'Se sumó un mes de más por error' });
    expect(minus.status).toBe(200);
    const after = (await ctx.prisma.business.findUniqueOrThrow({ where: { id } })).paidThrough!;
    expect(monthsBetween(before, after)).toBe(2);

    const hist = await adminC.get(`/admin/businesses/${id}/months`);
    expect(hist.body.map((a: { months: number }) => a.months)).toEqual([-1, 3]);
    expect(await ctx.prisma.notification.count({ where: { userId: owner.id, type: 'BUSINESS_PLAN_ADJUSTED' } })).toBe(2);
  });

  it('sin llaves de PayPal responde 503 con un mensaje claro', async () => {
    const owner = await createUser(ctx.prisma);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ownerC = await login(ctx.app, owner.email);
    const adminC = await login(ctx.app, admin.email);
    const created = await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`));
    await adminC.post(`/admin/businesses/${created.body.id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: created.body.id } });
    const r = await ownerC.post(`/me/businesses/invoices/${inv.id}/paypal`, {});
    expect(r.status).toBe(503);
    expect(r.body.detail).toMatch(/PayPal/);
  });
});
