import { createHash } from 'node:crypto';
import { addDays, todayInBogota } from '@travelcol/contracts';
import { PayoutsService } from '../../src/modules/payouts/payouts.service';
import { WompiPayoutsClient, type WompiPayoutEvent } from '../../src/modules/payouts/wompi-payouts.client';
import { baseCatalog, bookingBody, Client, createProvider, createService, createTestApp, createUser, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';

/**
 * Pago directo a negocios y proveedores con Wompi Pagos a terceros (pedido del 8-dic-2026):
 * cuenta cifrada que vuelve a revisión al cambiar, transferencia automática cuando la venta ya es del
 * prestador, evento firmado que la confirma y cancelaciones que respetan lo ya transferido.
 */
let ctx: TestCtx;
let wompi: WompiPayoutsClient;
let payouts: PayoutsService;
let refs: { hotelCat: string; destinationId: string; planId: string };
const SECRET = 'payouts_events_secret_test';

beforeAll(async () => {
  ctx = await createTestApp();
  wompi = ctx.app.get(WompiPayoutsClient);
  payouts = ctx.app.get(PayoutsService);
  jest.spyOn(wompi, 'banks').mockResolvedValue([{ id: 'bank-nequi', name: 'Nequi' }, { id: 'bank-bcol', name: 'Bancolombia' }]);
  const { destination } = await baseCatalog(ctx.prisma);
  const hotel = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'hoteles-y-hospedajes' },
    create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true },
    update: { supportsLodging: true },
  });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { hotelCat: hotel.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

const cuentaNequi = (extra: object = {}) => ({
  method: 'NEQUI', bankId: 'bank-nequi', bankName: 'Nequi', accountType: 'AHORROS', accountNumber: '310 555 1234',
  holderName: 'María Pérez', legalIdType: 'CC', legalId: '1.020.304.050', email: 'pagos@hotel.test', ...extra,
});

/** Evento firmado como lo hace Wompi: valores de signature.properties + timestamp + secreto (SHA-256). */
function evento(payoutId: string, status: string, failure?: { code: string; message: string }): WompiPayoutEvent {
  const transaction = { id: `trx-${uniq()}`, payoutId, status, ...(failure ? { failureReason: failure } : {}) };
  const properties = ['transaction.id', 'transaction.status', 'transaction.payoutId'];
  const timestamp = Math.floor(Date.now() / 1000);
  const checksum = createHash('sha256').update(transaction.id + status + payoutId + String(timestamp) + SECRET).digest('hex');
  return { event: 'transaction.updated', data: { transaction }, signature: { properties, checksum }, timestamp };
}

async function enviarEvento(ev: WompiPayoutEvent, checksum = ev.signature?.checksum) {
  const anon = await new Client(ctx.app).init();
  return anon.agent.post('/api/v1/webhooks/wompi-payouts').set('X-Event-Checksum', checksum ?? '').send(ev);
}

async function hotelConCuentaVerificada() {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`, categoryId: refs.hotelCat, destinationId: refs.destinationId, planId: refs.planId, rntNumber: '12345', rntVerifiedAt: new Date(),
      description: 'Hotel de prueba con piscina y zonas verdes para descansar.', address: 'Vereda 1', phone: '+573105551234',
      status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000),
    },
  });
  const ownerC = await login(ctx.app, owner.email);
  const admin = await createUser(ctx.prisma, 'ADMIN');
  const adminC = await login(ctx.app, admin.email);
  const acc = await ownerC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi());
  expect(acc.status).toBe(200);
  expect((await adminC.post(`/admin/payout-accounts/${acc.body.id}/review`, { decision: 'VERIFY' })).status).toBe(200);
  return { b, owner, ownerC, adminC };
}

async function reservaPagada(businessId: string, ownerC: Client, dias: number) {
  const r = (await ownerC.post(`/me/businesses/${businessId}/rooms`, {
    name: 'Doble estándar', description: 'Habitación con aire acondicionado y baño privado con agua caliente.',
    maxGuests: 2, beds: '1 cama doble', units: 2, basePriceCop: 150_000, amenities: ['wifi'],
  })).body;
  const u = await createUser(ctx.prisma);
  const c = await login(ctx.app, u.email);
  const checkIn = addDays(todayInBogota(), dias);
  const bk = (await c.post('/lodging-bookings', { roomId: r.id, checkIn, checkOut: addDays(checkIn, 2), guests: 2, contactPhone: '3105551234' })).body;
  const co = await c.post(`/me/lodging-bookings/${bk.id}/checkout`);
  await sendWebhook(ctx.app, wompiEvent({ id: `tx-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: 30_000_000 }));
  return { bk, c, checkIn };
}

describe('Cuenta donde el negocio recibe sus pagos', () => {
  it('se guarda cifrada y enmascarada; cada cambio vuelve a revisión y avisa al correo del dueño', async () => {
    const owner = await createUser(ctx.prisma);
    const b = await ctx.prisma.business.create({
      data: {
        ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`, categoryId: refs.hotelCat, destinationId: refs.destinationId, planId: refs.planId, rntNumber: '12345', rntVerifiedAt: new Date(),
        description: 'Hotel de prueba con piscina y zonas verdes para descansar.', address: 'Vereda 1', phone: '+573105551234', status: 'ACTIVE',
        paidThrough: new Date(Date.now() + 20 * 86_400_000),
      },
    });
    const ownerC = await login(ctx.app, owner.email);
    const otroC = await login(ctx.app, (await createUser(ctx.prisma)).email);

    expect((await ownerC.get('/payouts/banks')).body).toEqual([{ id: 'bank-nequi', name: 'Nequi' }, { id: 'bank-bcol', name: 'Bancolombia' }]);
    expect((await otroC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi())).status).toBe(404);
    expect((await ownerC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi({ accountNumber: '12345678' }))).status).toBe(400); // Nequi pide celular
    expect((await ownerC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi({ bankId: 'inventado' }))).status).toBe(400);

    const r = await ownerC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi());
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ method: 'NEQUI', bankName: 'Nequi', accountLast4: '1234', status: 'PENDING_REVIEW' });
    expect(JSON.stringify(r.body)).not.toContain('3105551234');
    expect(JSON.stringify(r.body)).not.toContain('1020304050');
    const row = await ctx.prisma.payoutAccount.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(row.accountNumberSealed).not.toContain('3105551234');
    expect(row.legalIdSealed).not.toContain('1020304050');
    expect(await ctx.prisma.emailOutbox.count({ where: { toEmail: owner.email, template: 'PAYOUT_ACCOUNT_CHANGED' } })).toBe(1);

    // Revisión: soporte ve, solo el admin decide; el dueño no puede autoaprobarse.
    const sup = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const lista = await sup.get('/admin/payout-accounts?status=PENDING_REVIEW');
    expect(lista.body.find((a: { id: string }) => a.id === r.body.id)).toMatchObject({ legalId: '1020304050', accountLast4: '1234' });
    expect((await sup.post(`/admin/payout-accounts/${r.body.id}/review`, { decision: 'VERIFY' })).status).toBe(403);
    expect((await ownerC.post(`/admin/payout-accounts/${r.body.id}/review`, { decision: 'VERIFY' })).status).toBe(403);
    expect((await admin.post(`/admin/payout-accounts/${r.body.id}/review`, { decision: 'REJECT' })).status).toBe(400); // sin motivo
    expect((await admin.post(`/admin/payout-accounts/${r.body.id}/review`, { decision: 'VERIFY' })).status).toBe(200);
    expect((await ownerC.get(`/me/businesses/${b.id}/payout-account`)).body.account.status).toBe('VERIFIED');

    // Cambiar la cuenta la devuelve a revisión.
    const cambio = await ownerC.put(`/me/businesses/${b.id}/payout-account`, cuentaNequi({ method: 'BANK', bankId: 'bank-bcol', bankName: 'Otro', accountNumber: '0011223344', accountType: 'CORRIENTE' }));
    expect(cambio.body).toMatchObject({ status: 'PENDING_REVIEW', bankName: 'Bancolombia', accountType: 'CORRIENTE', accountLast4: '3344' });
    expect(await ctx.prisma.emailOutbox.count({ where: { toEmail: owner.email, template: 'PAYOUT_ACCOUNT_CHANGED' } })).toBe(2);
  });
});

describe('Transferencia automática al hotel', () => {
  it('se programa al día siguiente de la llegada, sale a Wompi una sola vez y el evento firmado la cierra', async () => {
    const { b, ownerC, adminC } = await hotelConCuentaVerificada();
    const { bk, c, checkIn } = await reservaPagada(b.id, ownerC, 30);

    // Antes de la llegada no se programa nada.
    await payouts.schedule(new Date());
    expect(await ctx.prisma.payout.count({ where: { lodgingBookingId: bk.id } })).toBe(0);

    const despues = new Date(`${addDays(checkIn, 2)}T12:00:00-05:00`);
    await payouts.schedule(despues);
    await payouts.schedule(despues); // idempotente
    const p = await ctx.prisma.payout.findUniqueOrThrow({ where: { lodgingBookingId: bk.id } });
    // 300.000 − 8 % (24.000) − (2,65 % + $700) × 1,19 (10.294)
    expect(p).toMatchObject({ amountCop: 265_706, feeCop: 10_294, status: 'SCHEDULED' });

    const create = jest.spyOn(wompi, 'createPayout').mockImplementation(async () => ({ id: `wp-${uniq()}` }));
    await payouts.sendDue(despues);
    await payouts.sendDue(despues);
    expect(create).toHaveBeenCalledTimes(1);
    const [ref, tx, idem] = create.mock.calls[0]!;
    expect(ref).toBe(p.reference);
    expect(tx).toMatchObject({ bankId: 'bank-nequi', accountNumber: '3105551234', legalId: '1020304050', legalIdType: 'CC', amountInCents: 26_570_600, name: 'María Pérez' });
    expect(idem).toMatch(new RegExp(`^${p.id}`));
    const sent = await ctx.prisma.payout.findUniqueOrThrow({ where: { id: p.id } });
    expect(sent.status).toBe('SENT');

    // Ya enviada: el huésped no puede cancelar.
    expect((await c.post(`/me/lodging-bookings/${bk.id}/cancel`)).status).toBe(409);

    // Evento con firma alterada: rechazado.
    const ev = evento(sent.wompiPayoutId!, 'APPROVED');
    expect((await enviarEvento(ev, 'f'.repeat(64))).status).toBe(403);
    expect((await enviarEvento({ ...ev, data: { transaction: { ...ev.data.transaction!, status: 'FAILED' } } })).status).toBe(403);
    expect((await enviarEvento(ev)).status).toBe(200);
    expect((await enviarEvento(ev)).status).toBe(200); // reintento de Wompi: no duplica
    expect(await ctx.prisma.payout.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ status: 'PAID' });
    expect(await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } })).toMatchObject({ payoutStatus: 'PAID', payoutCop: 265_706, payoutFeeCop: 10_294 });
    expect(await ctx.prisma.notification.count({ where: { userId: b.ownerId, type: 'LODGING_PAYOUT' } })).toBe(1);
    // La liquidación manual ya no aplica.
    expect((await adminC.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 9_000, reference: 'TRF-X' })).status).toBe(409);
    create.mockRestore();
  });

  it('si el huésped cancela antes de que salga, la transferencia se rehace por lo que no se devuelve', async () => {
    const { b, ownerC } = await hotelConCuentaVerificada();
    const { bk, c } = await reservaPagada(b.id, ownerC, 2); // llega en 2 días: con Moderada se devuelve el 50 %
    await ctx.prisma.lodgingBooking.update({ where: { id: bk.id }, data: { cancellationPolicy: 'MODERATE' } });
    // Se fuerza una transferencia programada (como con PAYOUT_TIMING=ON_APPROVAL).
    await ctx.prisma.payout.create({ data: { reference: `TC-H-${bk.code}`, accountId: (await ctx.prisma.payoutAccount.findFirstOrThrow({ where: { businessId: b.id } })).id, lodgingBookingId: bk.id, amountCop: 265_706, feeCop: 10_294, dueAt: new Date(Date.now() + 3_600_000) } });
    const cancel = await c.post(`/me/lodging-bookings/${bk.id}/cancel`);
    expect(cancel.status).toBe(200);
    expect(await ctx.prisma.payout.count({ where: { lodgingBookingId: bk.id } })).toBe(0);
    const after = await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } });
    expect(after).toMatchObject({ status: 'CANCELLED', refundCop: 150_000, payoutStatus: 'PENDING' });
    await payouts.schedule(new Date(Date.now() + 10 * 86_400_000));
    const p = await ctx.prisma.payout.findUniqueOrThrow({ where: { lodgingBookingId: bk.id } });
    // Al hotel: lo no devuelto (150.000) menos 8 % (12.000) y el costo de la pasarela sobre lo cobrado (10.294).
    expect(p).toMatchObject({ amountCop: 127_706, feeCop: 10_294 });
  });

  it('un rechazo de Wompi queda fallido, avisa al dueño y la administración lo reintenta', async () => {
    const { b, ownerC, adminC } = await hotelConCuentaVerificada();
    const { bk, checkIn } = await reservaPagada(b.id, ownerC, 40);
    const despues = new Date(`${addDays(checkIn, 2)}T12:00:00-05:00`);
    await payouts.schedule(despues);
    const create = jest.spyOn(wompi, 'createPayout').mockImplementation(async () => ({ id: `wp-${uniq()}` }));
    await payouts.sendDue(despues);
    const p = await ctx.prisma.payout.findUniqueOrThrow({ where: { lodgingBookingId: bk.id } });
    expect(p).toMatchObject({ status: 'SENT', failureReason: null });
    expect((await enviarEvento(evento(p.wompiPayoutId!, 'FAILED', { code: 'ACC_01', message: 'Cuenta inexistente' }))).status).toBe(200);
    expect(await ctx.prisma.payout.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ status: 'FAILED', failureReason: 'ACC_01: Cuenta inexistente' });
    expect(await ctx.prisma.notification.count({ where: { userId: b.ownerId, type: 'PAYOUT_FAILED' } })).toBe(1);
    expect((await ownerC.post(`/admin/payouts/${p.id}/retry`)).status).toBe(403);
    expect((await adminC.post(`/admin/payouts/${p.id}/retry`)).status).toBe(200);
    expect((await ctx.prisma.payout.findUniqueOrThrow({ where: { id: p.id } })).status).toBe('SCHEDULED');
    create.mockRestore();
  });
});

describe('Transferencia automática al proveedor de experiencias', () => {
  it('liquida ventas − comisión al día siguiente de la experiencia y registra el pago en el libro', async () => {
    const { user, provider } = await createProvider(ctx.prisma);
    const pc = await login(ctx.app, user.email);
    const acc = await pc.put('/providers/me/payout-account', cuentaNequi({ method: 'BANK', bankId: 'bank-bcol', accountNumber: '00112233', holderName: 'Operador SAS', legalIdType: 'NIT', legalId: '900123456' }));
    expect(acc.status).toBe(200);
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.post(`/admin/payout-accounts/${acc.body.id}/review`, { decision: 'VERIFY' })).status).toBe(200);

    const { slot } = await createService(ctx.prisma, provider.id, { priceCop: 50_000, startsInHours: 72 });
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const b = await c.post('/bookings', bookingBody(slot.id, 2)); // 100.000
    const co = await c.post(`/bookings/${b.body.id}/checkout`);
    await sendWebhook(ctx.app, wompiEvent({ id: `tx-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: Number(co.body.params['amount-in-cents']) }));

    await payouts.schedule(new Date());
    expect(await ctx.prisma.providerSettlement.count({ where: { providerId: provider.id } })).toBe(0);

    await payouts.schedule(new Date(Date.now() + 5 * 86_400_000));
    const s = await ctx.prisma.providerSettlement.findFirstOrThrow({ where: { providerId: provider.id }, include: { payout: true } });
    expect(s).toMatchObject({ grossCop: 100_000, commissionCop: 12_000, netCop: 88_000, status: 'DRAFT', createdById: null });
    expect(s.payout).toMatchObject({ amountCop: 88_000, status: 'SCHEDULED' });

    const create = jest.spyOn(wompi, 'createPayout').mockImplementation(async () => ({ id: `wp-${uniq()}` }));
    await payouts.sendDue(new Date(Date.now() + 5 * 86_400_000));
    const sent = await ctx.prisma.payout.findUniqueOrThrow({ where: { id: s.payout!.id } });
    expect((await enviarEvento(evento(sent.wompiPayoutId!, 'APPROVED'))).status).toBe(200);
    expect((await ctx.prisma.providerSettlement.findUniqueOrThrow({ where: { id: s.id } })).status).toBe('PAID');
    const payoutEntry = await ctx.prisma.ledgerEntry.findFirstOrThrow({ where: { providerId: provider.id, type: 'PAYOUT' } });
    expect(payoutEntry.amountCop).toBe(-88_000);
    const mine = await pc.get('/providers/me/payout-account');
    expect(mine.body.payouts[0]).toMatchObject({ amountCop: 88_000, status: 'PAID' });
    create.mockRestore();
  });
});
