import { resetEnvCache } from '../../src/config/env';
import { bookingBody, createProvider, createService, createTestApp, createUser, login, TestCtx } from './helpers';

/** Pasarela simulada (WOMPI_SIMULATOR=true sin llaves): solo para probar en local, sin dinero. */
const ORIGINAL = { ...process.env };
let ctx: TestCtx;
beforeAll(async () => {
  for (const k of ['WOMPI_PUBLIC_KEY', 'WOMPI_PRIVATE_KEY', 'WOMPI_INTEGRITY_SECRET', 'WOMPI_EVENTS_SECRET']) process.env[k] = '';
  process.env.WOMPI_SIMULATOR = 'true';
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.close();
  process.env = ORIGINAL;
  resetEnvCache();
});

async function reservar() {
  const { provider } = await createProvider(ctx.prisma);
  const { slot } = await createService(ctx.prisma, provider.id);
  const tourist = await createUser(ctx.prisma);
  const tc = await login(ctx.app, tourist.email);
  const b = await tc.post('/bookings', bookingBody(slot.id, 2));
  expect(b.status).toBe(201);
  const co = await tc.post(`/bookings/${b.body.id}/checkout`);
  expect(co.status).toBe(201);
  const p = co.body.params as Record<string, string>;
  const datos = {
    publicKey: p['public-key'], reference: p.reference, amountInCents: Number(p['amount-in-cents']), currency: 'COP',
    signature: p['signature:integrity'], redirectUrl: p['redirect-url'],
  };
  return { tc, bookingId: b.body.id as string, paymentId: co.body.paymentId as string, checkoutUrl: co.body.checkoutUrl as string, datos };
}

describe('Pasarela de pago simulada', () => {
  it('la tarjeta 4242 aprueba y confirma la reserva por el mismo camino del webhook', async () => {
    const r = await reservar();
    expect(r.checkoutUrl).toBe('http://localhost:3000/pago-simulado');
    const pago = await r.tc.post('/payments/simulador', { ...r.datos, method: 'CARD', cardNumber: '4242 4242 4242 4242' });
    expect(pago.status).toBe(200);
    expect(pago.body.status).toBe('APPROVED');
    expect(pago.body.redirectUrl).toMatch(/[?&]id=sim-/);
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: r.bookingId } })).status).toBe('CONFIRMED');
    // La página de regreso verifica la transacción simulada desde el servidor.
    const txId = new URL(pago.body.redirectUrl).searchParams.get('id')!;
    const sync = await r.tc.post(`/payments/${r.paymentId}/sync?transactionId=${txId}`);
    expect(sync.body).toMatchObject({ status: 'APPROVED', verified: true });
  });

  it('4111 y Nequi 3992222222 rechazan; un monto alterado se bloquea por la firma', async () => {
    const r = await reservar();
    expect((await r.tc.post('/payments/simulador', { ...r.datos, amountInCents: 100, method: 'CARD', cardNumber: '4242424242424242' })).status).toBe(400);
    const no = await r.tc.post('/payments/simulador', { ...r.datos, method: 'CARD', cardNumber: '4111111111111111' });
    expect(no.body.status).toBe('DECLINED');
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: r.bookingId } })).status).toBe('PENDING_PAYMENT');
    const r2 = await reservar();
    expect((await r2.tc.post('/payments/simulador', { ...r2.datos, method: 'NEQUI', phone: '3992222222' })).body.status).toBe('DECLINED');
  });
});
