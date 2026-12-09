import { PayoutsService } from '../../src/modules/payouts/payouts.service';
import { createProvider, createService, createTestApp, createUser, login, paidBooking, TestCtx } from './helpers';

/** Pago directo al proveedor apenas se aprueba el cobro (sin llaves de Wompi: transferencia manual). */
let ctx: TestCtx;
let payouts: PayoutsService;
beforeAll(async () => {
  ctx = await createTestApp();
  payouts = ctx.app.get(PayoutsService);
});
afterAll(async () => ctx.close());

const cuenta = {
  bankCode: '1507', accountType: 'AHORROS', accountNumber: '300 123 4567', holderName: 'Operador de Prueba',
  holderEmail: 'pagos@operador.co', personType: 'NATURAL', legalIdType: 'CC', legalId: '1.020.304.050', confirmOwnership: true,
};

describe('Pagos a proveedores', () => {
  it('cifra la cuenta, espera la verificación y paga la venta apenas se aprueba', async () => {
    const { user, provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id, { priceCop: 60_000 });
    const pc = await login(ctx.app, user.email);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const ac = await login(ctx.app, admin.email);
    const tourist = await createUser(ctx.prisma);
    const tc = await login(ctx.app, tourist.email);

    // Venta antes de registrar cuenta: queda esperando la cuenta.
    const r = await paidBooking(ctx, tc, slot.id, 2);
    let d = await ctx.prisma.disbursement.findUniqueOrThrow({ where: { bookingId: r.bookingId } });
    expect(d.status).toBe('QUEUED');
    const booking = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: r.bookingId } });
    expect(d.amountCop).toBe(booking.providerNetCop);
    await payouts.process();
    expect((await ctx.prisma.disbursement.findUniqueOrThrow({ where: { id: d.id } })).status).toBe('WAITING_ACCOUNT');

    // Registro de la cuenta: se guarda cifrada y solo se muestran los últimos 4 dígitos.
    expect((await pc.put('/providers/me/payout-account', { ...cuenta, confirmOwnership: false })).status).toBe(400);
    const saved = await pc.put('/providers/me/payout-account', cuenta);
    expect(saved.status).toBe(200);
    expect(saved.body.accountLast4).toBe('4567');
    expect(JSON.stringify(saved.body)).not.toContain('3001234567');
    const row = await ctx.prisma.payoutAccount.findUniqueOrThrow({ where: { providerId: provider.id } });
    expect(row.accountNumberEnc).not.toContain('3001234567');
    expect(row.status).toBe('PENDING');

    // El proveedor no puede verificarse a sí mismo; la administración sí.
    expect((await pc.post(`/admin/payout-accounts/${row.id}/review`, { decision: 'VERIFIED' })).status).toBe(403);
    const reveal = await ac.post(`/admin/payout-accounts/${row.id}/reveal`);
    expect(reveal.body.accountNumber).toBe('3001234567');
    expect((await ac.post(`/admin/payout-accounts/${row.id}/review`, { decision: 'VERIFIED', notes: 'Certificado ok' })).status).toBe(200);
    expect((await ctx.prisma.disbursement.findUniqueOrThrow({ where: { id: d.id } })).status).toBe('QUEUED');

    // Sin llaves de Wompi Pagos a terceros: queda para transferencia manual con la liquidación preparada.
    await payouts.process();
    d = await ctx.prisma.disbursement.findUniqueOrThrow({ where: { id: d.id } });
    expect(d.status).toBe('MANUAL');
    expect(d.settlementId).not.toBeNull();
    expect((await ac.post(`/admin/disbursements/${d.id}/paid`, { reference: 'NEQUI-778899' })).status).toBe(200);
    d = await ctx.prisma.disbursement.findUniqueOrThrow({ where: { id: d.id } });
    expect(d.status).toBe('PAID');
    const ledger = await ctx.prisma.ledgerEntry.findMany({ where: { providerId: provider.id } });
    expect(ledger.reduce((a, e) => a + e.amountCop, 0)).toBe(0);
    expect((await ctx.prisma.providerSettlement.findUniqueOrThrow({ where: { id: d.settlementId! } })).status).toBe('PAID');
    // Otra marca de pago no duplica nada.
    expect((await ac.post(`/admin/disbursements/${d.id}/paid`, { reference: 'NEQUI-778899' })).status).toBe(409);

    // El proveedor ve su historial.
    const mine = await pc.get('/providers/me/payout-account');
    expect(mine.body.disbursements[0].status).toBe('PAID');
    expect(mine.body.automatic).toBe(false);

    // Cambiar la cuenta la devuelve a revisión.
    await pc.put('/providers/me/payout-account', { ...cuenta, bankCode: '1007', accountNumber: '12345678901' });
    expect((await ctx.prisma.payoutAccount.findUniqueOrThrow({ where: { providerId: provider.id } })).status).toBe('PENDING');
  });

  it('un dueño no puede ver ni cambiar la cuenta de cobro de un negocio ajeno', async () => {
    const owner = await createUser(ctx.prisma);
    const other = await createUser(ctx.prisma);
    const { destination } = await import('./helpers').then((h) => h.baseCatalog(ctx.prisma));
    const cat = await ctx.prisma.businessCategory.upsert({ where: { slug: 'panaderias' }, create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'croissant' }, update: {} });
    const plan = await ctx.prisma.subscriptionPlan.findFirst() ?? await ctx.prisma.subscriptionPlan.create({ data: { slug: `p-${Date.now()}`, name: 'Básico', description: 'x', priceCop: 49_900 } });
    const b = await ctx.prisma.business.create({
      data: { ownerId: owner.id, slug: `n-${Date.now()}`, name: 'Hotel prueba', categoryId: cat.id, destinationId: destination.id, planId: plan.id, description: 'Negocio de prueba con descripción suficiente.', address: 'Calle 1', phone: '+573105551234' },
    });
    const oc = await login(ctx.app, other.email);
    expect((await oc.get(`/me/businesses/${b.id}/payout-account`)).status).toBe(404);
    expect((await oc.put(`/me/businesses/${b.id}/payout-account`, cuenta)).status).toBe(404);
    const mc = await login(ctx.app, owner.email);
    expect((await mc.put(`/me/businesses/${b.id}/payout-account`, cuenta)).status).toBe(200);
  });
});
