import { bookingBody, createProvider, createService, createTestApp, createUser, login, TestCtx, uniq } from './helpers';
import { experienceCommissionBps, lodgingCommissionBps, lodgingSplit } from '../../src/common/commission';

/**
 * Comisión según el plan del vendedor (Leonel, 11-dic-2026): sin plan pago se cobra 12 % en
 * experiencias y 8 % en hospedaje; con un negocio en Destacado o Premium vigente, 0 %.
 */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; gratis: string; pago: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const destination = await ctx.prisma.destination.upsert({ where: { slug: 'villeta' }, create: { slug: 'villeta', name: 'Villeta', department: 'Cundinamarca', summary: 'x', description: 'x', isPilot: true }, update: {} });
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'tiendas-de-barrio' }, create: { slug: 'tiendas-de-barrio', name: 'Tiendas', description: 'Prueba', icon: 'store' }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.create({ data: { slug: `gratis-${uniq()}`, name: 'Gratis', description: 'Prueba', priceCop: 0 } });
  const pago = await ctx.prisma.subscriptionPlan.create({ data: { slug: `destacado-${uniq()}`, name: 'Destacado', description: 'Prueba', priceCop: 29_900 } });
  refs = { categoryId: category.id, destinationId: destination.id, gratis: gratis.id, pago: pago.id };
});
afterAll(async () => ctx.close());

async function negocio(ownerId: string, planId: string, paidThrough: Date | null) {
  return ctx.prisma.business.create({
    data: {
      ownerId, planId, categoryId: refs.categoryId, destinationId: refs.destinationId, slug: `neg-${uniq()}`, name: `Negocio ${uniq()}`,
      description: 'Negocio de prueba para comisiones.', address: 'Calle 1', phone: '+573001112233', status: 'ACTIVE', paidThrough,
    },
  });
}

describe('Comisión según el plan del vendedor', () => {
  it('experiencias: 12 % sin negocio o con plan Gratis, 0 % con plan pago vigente', async () => {
    const { user, provider } = await createProvider(ctx.prisma);
    expect(await experienceCommissionBps(ctx.prisma, provider.id, 1200)).toBe(1200);
    await negocio(user.id, refs.gratis, null);
    expect(await experienceCommissionBps(ctx.prisma, provider.id, 1200)).toBe(1200);
    // Plan pago vencido no cuenta.
    const vencido = await negocio(user.id, refs.pago, new Date(Date.now() - 86_400_000));
    expect(await experienceCommissionBps(ctx.prisma, provider.id, 1200)).toBe(1200);
    await ctx.prisma.business.update({ where: { id: vencido.id }, data: { paidThrough: new Date(Date.now() + 20 * 86_400_000) } });
    expect(await experienceCommissionBps(ctx.prisma, provider.id, 1200)).toBe(0);

    // La reserva guarda la comisión que corresponde al momento de reservar.
    const { slot } = await createService(ctx.prisma, provider.id, { priceCop: 50_000 });
    const c = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const r = await c.post('/bookings', bookingBody(slot.id, 2));
    expect(r.status).toBe(201);
    const b = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(b).toMatchObject({ commissionBps: 0, commissionCop: 0, providerNetCop: 100_000 });
  });

  it('hospedaje: 8 % al hotel en plan Gratis y 0 % con plan pago; se calcula sobre lo retenido', async () => {
    const owner = await createUser(ctx.prisma);
    const gratis = await negocio(owner.id, refs.gratis, null);
    const pago = await negocio(owner.id, refs.pago, new Date(Date.now() + 20 * 86_400_000));
    expect(await lodgingCommissionBps(ctx.prisma, gratis.id)).toBe(800);
    expect(await lodgingCommissionBps(ctx.prisma, pago.id)).toBe(0);
    expect(lodgingSplit({ totalCop: 300_000, refundCop: null, commissionBps: 800 })).toEqual({ retained: 300_000, commissionCop: 24_000, afterCommission: 276_000 });
    // Con reembolso parcial, la comisión es sobre lo que el hotel conserva.
    expect(lodgingSplit({ totalCop: 300_000, refundCop: 150_000, commissionBps: 800 })).toEqual({ retained: 150_000, commissionCop: 12_000, afterCommission: 138_000 });
    expect(lodgingSplit({ totalCop: 300_000, refundCop: null, commissionBps: 0 }).commissionCop).toBe(0);
  });
});
