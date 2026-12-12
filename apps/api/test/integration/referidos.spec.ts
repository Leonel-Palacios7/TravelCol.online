import { REFERRAL_BONUS_MONTHS } from '@travelcol/contracts';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/**
 * Referidos (Leonel, 12-dic-2026): el negocio que trae a otro que paga un plan gana 1 mes.
 * El premio es una sola vez por invitado, solo cuando el invitado paga una cuota con valor.
 */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string; gratisId: string };
const DIA = 86_400_000;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const cat = await ctx.prisma.businessCategory.upsert({ where: { slug: 'tiendas-de-barrio' }, create: { slug: 'tiendas-de-barrio', name: 'Tiendas', description: 'Prueba', icon: 'store' }, update: {} });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'gratis' }, create: { slug: 'gratis', name: 'Gratis', description: 'Prueba', priceCop: 0, maxPhotos: 3, statsEnabled: false, linksEnabled: false, sortOrder: 1 }, update: {} });
  refs = { categoryId: cat.id, destinationId: destination.id, planId: plan.id, gratisId: gratis.id };
});
afterAll(async () => ctx.close());

const body = (extra: Record<string, unknown> = {}) => ({
  categoryId: refs.categoryId, destinationId: refs.destinationId, planId: refs.planId, name: `Negocio ${uniq()}`,
  description: 'Atención amable, buenos precios y domicilios en el casco urbano del municipio.',
  address: 'Calle 3 # 2-10', phone: '310 555 1234', acceptTerms: true, ...extra,
});

async function dueño() {
  const user = await createUser(ctx.prisma);
  return { user, c: await login(ctx.app, user.email) };
}
async function admin() {
  return login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
}
async function pagarPrimeraCuota(adminC: Client, businessId: string) {
  expect((await adminC.post(`/admin/businesses/${businessId}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
  const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId, status: { in: ['PENDING', 'OVERDUE'] } } });
  const r = await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'EFECTIVO', reference: `REC-${uniq()}` });
  expect(r.status).toBe(200);
  return r;
}

describe('Referidos', () => {
  it('cada negocio nuevo recibe su código, que solo ve su dueño', async () => {
    const { c } = await dueño();
    const r = await c.post('/me/businesses', body());
    expect(r.status).toBe(201);
    const mine = (await c.get('/me/businesses')).body.find((b: { id: string }) => b.id === r.body.id);
    expect(mine.referralCode).toMatch(/^[A-Z0-9]{8}$/);
    expect(mine.referrals).toMatchObject({ invited: 0, rewarded: 0 });
    // No sale en ninguna vista pública.
    await ctx.prisma.business.update({ where: { id: r.body.id }, data: { status: 'ACTIVE', paidThrough: new Date(Date.now() + 30 * DIA) } });
    const slug = (await ctx.prisma.business.findUniqueOrThrow({ where: { id: r.body.id } })).slug;
    const anon = await new Client(ctx.app).init();
    const pub = await anon.get(`/businesses/${slug}`);
    expect(pub.status).toBe(200);
    expect(JSON.stringify(pub.body)).not.toContain(mine.referralCode);
    expect(JSON.stringify((await anon.get(`/businesses?q=${encodeURIComponent(mine.name)}`)).body)).not.toContain(mine.referralCode);
  });

  it('código inexistente o propio se rechaza', async () => {
    const { c } = await dueño();
    const propio = await c.post('/me/businesses', body());
    const codigo = (await ctx.prisma.business.findUniqueOrThrow({ where: { id: propio.body.id } })).referralCode!;
    expect((await c.post('/me/businesses', body({ referralCode: 'ZZZZZZZZ' }))).status).toBe(400);
    expect((await c.post('/me/businesses', body({ referralCode: codigo }))).status).toBe(400);
    expect((await c.post('/me/businesses', body({ referralCode: 'corto' }))).status).toBe(400);
  });

  it('quien invita con plan pago al día gana el mes de una vez, y solo una vez por invitado', async () => {
    const adminC = await admin();
    const { c: cA } = await dueño();
    const a = await cA.post('/me/businesses', body());
    const fin = new Date(Date.now() + 20 * DIA);
    await ctx.prisma.business.update({ where: { id: a.body.id }, data: { status: 'ACTIVE', paidThrough: fin } });
    const codigoA = (await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } })).referralCode!;

    const { c: cB } = await dueño();
    const b = await cB.post('/me/businesses', body({ referralCode: codigoA.toLowerCase() }));
    expect(b.status).toBe(201);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: b.body.id } })).referredById).toBe(a.body.id);
    // Antes de que B pague no hay premio.
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } })).paidThrough!.getTime()).toBe(fin.getTime());

    await pagarPrimeraCuota(adminC, b.body.id);
    const despuesA = await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } });
    const dias = (despuesA.paidThrough!.getTime() - fin.getTime()) / DIA;
    expect(dias).toBeGreaterThan(27 * REFERRAL_BONUS_MONTHS);
    expect(dias).toBeLessThan(32 * REFERRAL_BONUS_MONTHS);
    expect(despuesA.referralCreditMonths).toBe(0);
    expect(await ctx.prisma.businessMonthAdjustment.count({ where: { businessId: a.body.id } })).toBe(1);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: b.body.id } })).referralRewardedAt).not.toBeNull();
    expect((await cA.get('/me/businesses')).body.find((x: { id: string }) => x.id === a.body.id).referrals).toMatchObject({ invited: 1, rewarded: 1 });

    // Segunda cuota de B: no vuelve a premiar.
    const b0 = await ctx.prisma.business.findUniqueOrThrow({ where: { id: b.body.id } });
    await ctx.prisma.businessInvoice.create({
      data: { code: `NG-${uniq()}`, businessId: b.body.id, planId: refs.planId, periodStart: b0.paidThrough!, periodEnd: new Date(b0.paidThrough!.getTime() + 30 * DIA), amountCop: 39_900, months: 1, dueAt: new Date(Date.now() + 5 * DIA) },
    });
    const inv2 = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: b.body.id, status: 'PENDING' } });
    expect((await adminC.post(`/admin/business-invoices/${inv2.id}/pay`, { method: 'EFECTIVO', reference: `REC-${uniq()}` })).status).toBe(200);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } })).paidThrough!.getTime()).toBe(despuesA.paidThrough!.getTime());
    // Aviso al que invitó.
    expect(await ctx.prisma.notification.count({ where: { userId: a.body.id ? despuesA.ownerId : '', type: 'BUSINESS_REFERRAL_REWARD' } })).toBe(1);
  });

  it('quien invita en plan Gratis acumula el mes y se aplica con su próximo pago', async () => {
    const adminC = await admin();
    const { c: cA } = await dueño();
    const a = await cA.post('/me/businesses', body({ planId: refs.gratisId }));
    await ctx.prisma.business.update({ where: { id: a.body.id }, data: { status: 'ACTIVE', paidThrough: null } });
    const codigoA = (await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } })).referralCode!;

    const { c: cB } = await dueño();
    const b = await cB.post('/me/businesses', body({ referralCode: codigoA }));
    await pagarPrimeraCuota(adminC, b.body.id);
    const tras = await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } });
    expect(tras.paidThrough).toBeNull();
    expect(tras.referralCreditMonths).toBe(REFERRAL_BONUS_MONTHS);

    // A sube a un plan pago: su primer pago trae bienvenida + el mes por referido.
    await ctx.prisma.business.update({ where: { id: a.body.id }, data: { planId: refs.planId } });
    await ctx.prisma.businessInvoice.create({
      data: { code: `NG-${uniq()}`, businessId: a.body.id, planId: refs.planId, periodStart: new Date(), periodEnd: new Date(Date.now() + 30 * DIA), amountCop: 39_900, months: 1, dueAt: new Date(Date.now() + 5 * DIA) },
    });
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: a.body.id, status: 'PENDING' } });
    const r = await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'EFECTIVO', reference: `REC-${uniq()}` });
    expect(r.status).toBe(200);
    expect(r.body.bonusMonths).toBe(1 + REFERRAL_BONUS_MONTHS);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: a.body.id } })).referralCreditMonths).toBe(0);
  });

  it('el primer pago de un plan de 12 meses suma bienvenida y plan anual (2 meses de regalo)', async () => {
    const adminC = await admin();
    const { c } = await dueño();
    const n = await c.post('/me/businesses', body({ billingMonths: 12 }));
    expect(n.status).toBe(201);
    const r = await pagarPrimeraCuota(adminC, n.body.id);
    expect(r.body.bonusMonths).toBe(2);
  });
});
