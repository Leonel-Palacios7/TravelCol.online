import { resetEnvCache } from '../../src/config/env';
import { BusinessesService } from '../../src/modules/businesses/businesses.service';
import { baseCatalog, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Prueba gratis de 10 días de Destacado/Premium: una vez por negocio; sin pago, vuelve a Gratis. */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string };
let gratisId: string;
let destacadoId: string;
const DIA = 86_400_000;

beforeAll(async () => {
  process.env.BUSINESS_TRIAL_DAYS = '10';
  resetEnvCache();
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'panaderias' }, create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'bread' }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'gratis' }, create: { slug: 'gratis', name: 'Gratis', description: 'Prueba', priceCop: 0, maxPhotos: 3, statsEnabled: false, linksEnabled: false, sortOrder: 1 }, update: {} });
  const destacado = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'destacado' }, create: { slug: 'destacado', name: 'Destacado', description: 'Prueba', priceCop: 29_900, maxPhotos: 15, statsEnabled: true, isFeatured: true, sortOrder: 2 }, update: {} });
  refs = { categoryId: category.id, destinationId: destination.id };
  gratisId = gratis.id;
  destacadoId = destacado.id;
});
afterAll(async () => {
  process.env.BUSINESS_TRIAL_DAYS = '0';
  resetEnvCache();
  await ctx.close();
});

const body = (name: string, planId: string) => ({
  ...refs, planId, name, description: 'Pan francés, almojábanas y pandeyucas recién horneados cada mañana.',
  address: 'Calle 3 # 2-10, Villeta', phone: '310 555 7777', website: 'https://instagram.com/panaderia', acceptTerms: true,
});

describe('Prueba gratis de planes pagos', () => {
  it('un negocio nuevo en Destacado se publica con 10 días gratis y, sin pago, pasa a Gratis', async () => {
    const ownerC = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const adminC = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const id: string = (await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`, destacadoId))).body.id;
    const antes = Date.now();
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);

    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(b.status).toBe('ACTIVE');
    expect(b.planId).toBe(destacadoId);
    expect(b.invoices).toHaveLength(0);
    expect(b.trialEndsAt!.getTime()).toBeGreaterThanOrEqual(antes + 10 * DIA - 5_000);
    expect(b.paidThrough!.getTime()).toBe(b.trialEndsAt!.getTime());
    expect((await ownerC.get(`/me/businesses/${id}/stats`)).status).toBe(200);
    const aviso = await ctx.prisma.notification.findFirst({ where: { userId: b.ownerId, type: 'BUSINESS_REVIEWED' }, orderBy: { createdAt: 'desc' } });
    expect(aviso?.body).toContain('10 días gratis');

    const svc = ctx.app.get(BusinessesService);
    // A 3 días del final llega la cuota, con el aviso de la prueba.
    await svc.runBilling(new Date(b.trialEndsAt!.getTime() - 3 * DIA));
    const cuota = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });
    expect(cuota.planId).toBe(destacadoId);
    expect((await ctx.prisma.notification.findFirst({ where: { userId: b.ownerId, type: 'BUSINESS_INVOICE_ISSUED' } }))?.body).toContain('prueba gratis');

    // Termina la prueba sin pago: sigue publicado, pero en Gratis.
    await svc.runBilling(new Date(b.trialEndsAt!.getTime() + 1_000));
    const fin = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(fin.status).toBe('ACTIVE');
    expect(fin.planId).toBe(gratisId);
    expect(fin.paidThrough).toBeNull();
    expect(fin.trialEndsAt).not.toBeNull();
    expect((await ownerC.get(`/me/businesses/${id}/stats`)).status).toBe(403);

    // Pagar la cuota después lo devuelve a Destacado (con el mes de regalo del primer pago).
    expect((await adminC.post(`/admin/business-invoices/${cuota.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-P1' })).status).toBe(200);
    const pagado = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(pagado.planId).toBe(destacadoId);
    expect(pagado.paidThrough!.getTime()).toBeGreaterThan(Date.now() + 50 * DIA);

    // La prueba no se repite: volver a Gratis y subir otra vez exige pagar.
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: gratisId })).status).toBe(200);
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: destacadoId })).status).toBe(200);
    const otra = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: { where: { status: 'PENDING' } } } });
    expect(otra.planId).toBe(gratisId);
    expect(otra.invoices).toHaveLength(1);
  });

  it('un negocio en Gratis que sube a Destacado lo usa de inmediato durante la prueba', async () => {
    const ownerC = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const adminC = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const id: string = (await ownerC.post('/me/businesses', body(`Panadería ${uniq()}`, gratisId))).body.id;
    await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    expect((await ownerC.patch(`/me/businesses/${id}`, { planId: destacadoId })).status).toBe(200);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(b.planId).toBe(destacadoId);
    expect(b.invoices).toHaveLength(0);
    expect(b.trialEndsAt).not.toBeNull();
    expect((await ctx.prisma.auditLog.count({ where: { entityId: id, action: 'BUSINESS_TRIAL_STARTED' } }))).toBe(1);
  });
});
