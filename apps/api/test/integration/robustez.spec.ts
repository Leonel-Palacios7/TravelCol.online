import { resetEnvCache } from '../../src/config/env';
import { PaymentsService } from '../../src/modules/payments/payments.service';
import { simulatedTransactions } from '../../src/modules/payments/wompi.client';
import { AlertsService } from '../../src/modules/notifications/alerts.service';
import { Client, bookingBody, createProvider, createService, createTestApp, createUser, login, TestCtx } from './helpers';

/** Interruptores de módulos, nueva aceptación legal, conciliación de pagos, alertas y configuración pública. */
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

function setEnv(vars: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  resetEnvCache();
}

describe('Interruptores de módulos', () => {
  afterEach(() => setEnv({ MODULO_EXPERIENCIAS: undefined, MODULO_HOSPEDAJE: undefined, MODULO_PAYPAL: undefined }));

  it('con experiencias apagadas, catálogo y reservas responden 404 y el directorio sigue', async () => {
    const anon = await new Client(ctx.app).init();
    expect((await anon.get('/services')).status).toBe(200);
    setEnv({ MODULO_EXPERIENCIAS: 'false' });
    expect((await anon.get('/services')).status).toBe(404);
    expect((await anon.get('/services/featured')).status).toBe(404);
    const dest = await anon.get('/destinations');
    expect(dest.status).toBe(200);
    // Orden fijo: Sasaima, Villeta y La Vega primero.
    const slugs = (dest.body as { slug: string }[]).map((d) => d.slug).filter((s) => ['sasaima', 'villeta', 'la-vega'].includes(s));
    expect(slugs).toEqual(['sasaima', 'villeta', 'la-vega'].filter((s) => slugs.includes(s)));
    expect((await anon.get('/businesses')).status).toBe(200);
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    expect((await c.get('/bookings/me')).status).toBe(404);
    const ofertas = await anon.get('/offers');
    expect(ofertas.status).toBe(200);
    expect(ofertas.body.experiences ?? []).toHaveLength(0);
    const cfg = await anon.get('/config/publica');
    expect(cfg.body.modulos).toEqual({ experiencias: false, hospedaje: true, paypal: true });
  });

  it('hospedaje y PayPal se apagan por separado', async () => {
    const anon = await new Client(ctx.app).init();
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    expect((await c.get('/me/lodging-bookings')).status).toBe(200);
    setEnv({ MODULO_HOSPEDAJE: 'false', MODULO_PAYPAL: 'false' });
    expect((await c.get('/me/lodging-bookings')).status).toBe(404);
    expect((await c.post('/payments/paypal/orders', {})).status).toBe(404);
    // Los webhooks nunca se bloquean (un pago en curso debe poder confirmarse).
    expect((await anon.post('/webhooks/paypal', {})).status).not.toBe(404);
  });
});

describe('Configuración pública', () => {
  afterEach(() => setEnv({ EMPRESA_RAZON_SOCIAL: undefined, EMPRESA_NIT: undefined }));
  it('expone los datos legales de la empresa configurados', async () => {
    setEnv({ EMPRESA_RAZON_SOCIAL: 'TravelCol S.A.S.', EMPRESA_NIT: '901.000.000-1' });
    const anon = await new Client(ctx.app).init();
    const r = await anon.get('/config/publica');
    expect(r.status).toBe(200);
    expect(r.body.empresa).toMatchObject({ razonSocial: 'TravelCol S.A.S.', nit: '901.000.000-1', rnt: null });
  });
});

describe('Nueva versión de documentos legales', () => {
  it('pide aceptar la versión vigente y deja constancia', async () => {
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const now = new Date();
    const terms = await ctx.prisma.legalDocumentVersion.create({
      data: { type: 'TERMS', version: `t-${Date.now()}`, title: 'Términos (prueba)', content: '...', publishedAt: new Date(now.getTime() - 1000) },
    });
    const r1 = await c.get('/users/me/legal');
    expect(r1.status).toBe(200);
    expect(r1.body.pending.map((d: { id: string }) => d.id)).toContain(terms.id);
    const acc = await c.post('/users/me/legal/accept', { documentIds: [terms.id] });
    expect(acc.status).toBe(200);
    expect(acc.body.accepted).toBe(1);
    const r2 = await c.get('/users/me/legal');
    expect(r2.body.pending.map((d: { id: string }) => d.id)).not.toContain(terms.id);
    const rec = await ctx.prisma.consentRecord.findFirst({ where: { userId: u.id, legalDocumentId: terms.id } });
    expect(rec?.granted).toBe(true);
    // Un id que no está pendiente no crea registros.
    const again = await c.post('/users/me/legal/accept', { documentIds: [terms.id] });
    expect(again.body.accepted).toBe(0);
    await ctx.prisma.consentRecord.deleteMany({ where: { legalDocumentId: terms.id } });
    await ctx.prisma.legalDocumentVersion.delete({ where: { id: terms.id } });
  });
});

describe('Conciliación automática con Wompi', () => {
  it('confirma un pago aprobado cuyo webhook nunca llegó', async () => {
    const { provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id);
    const tourist = await createUser(ctx.prisma);
    const tc = await login(ctx.app, tourist.email);
    const b = await tc.post('/bookings', bookingBody(slot.id, 2));
    const co = await tc.post(`/bookings/${b.body.id}/checkout`);
    expect(co.status).toBe(201);
    const payment = await ctx.prisma.payment.update({
      where: { id: co.body.paymentId }, data: { createdAt: new Date(Date.now() - 45 * 60_000) },
    });
    simulatedTransactions.set('sim-conc-1', {
      id: 'sim-conc-1', status: 'APPROVED', reference: payment.reference,
      amount_in_cents: Number(payment.amountInCents), currency: payment.currency,
    });
    const n = await ctx.app.get(PaymentsService).reconcilePending();
    expect(n).toBeGreaterThanOrEqual(1);
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: b.body.id } })).status).toBe('CONFIRMED');
  });
});

describe('Alertas de operación', () => {
  it('avisa a los administradores y no repite la misma alerta en una hora', async () => {
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const alerts = ctx.app.get(AlertsService);
    const t0 = Date.now();
    expect(await alerts.enviar('prueba-x', 'Alerta de prueba', 'detalle', 'aviso', t0)).toBe(true);
    expect(await alerts.enviar('prueba-x', 'Alerta de prueba', 'detalle', 'aviso', t0 + 60_000)).toBe(false);
    expect(await alerts.enviar('prueba-x', 'Alerta de prueba', 'detalle', 'aviso', t0 + AlertsService.SILENCIO_MS + 1)).toBe(true);
    const notifs = await ctx.prisma.notification.count({ where: { userId: admin.id, type: 'OPS_ALERT' } });
    expect(notifs).toBe(2);
  });
});

describe('Constancias de aceptación', () => {
  it('el registro guarda la IP cifrada y la solicitud de proveedor registra sus condiciones', async () => {
    const v = `c-${Date.now()}`;
    const [terms, prov] = await Promise.all([
      ctx.prisma.legalDocumentVersion.create({ data: { type: 'TERMS', version: v, title: 'T', content: '.', publishedAt: new Date(Date.now() - 1000) } }),
      ctx.prisma.legalDocumentVersion.create({ data: { type: 'PROVIDER_TERMS', version: v, title: 'P', content: '.', publishedAt: new Date(Date.now() - 1000) } }),
    ]);
    const anon = await new Client(ctx.app).init();
    const email = `reg-${Date.now()}@prueba.test`;
    expect((await anon.post('/auth/register', { fullName: 'Ana Prueba', email, password: 'Segura-12345', phone: '3105551234', acceptTerms: true })).status).toBe(201);
    const u = await ctx.prisma.user.findUniqueOrThrow({ where: { email } });
    const reg = await ctx.prisma.consentRecord.findFirstOrThrow({ where: { userId: u.id, legalDocumentId: terms.id } });
    expect(reg.ipHash).toMatch(/^[a-f0-9]{64}$/);

    const t = await createUser(ctx.prisma);
    const c = await login(ctx.app, t.email);
    const app = await c.post('/provider-applications', {
      businessName: 'Caminatas Gualivá', legalName: 'Caminatas Gualivá SAS', taxId: `90${Date.now().toString().slice(-7)}-1`, rntNumber: '12345',
      contactPhone: '3109876543', description: 'Operador local de caminatas y experiencias rurales en Villeta y alrededores.', destinationSlug: 'villeta', acceptProviderTerms: true,
    });
    expect(app.status).toBe(201);
    const pc = await ctx.prisma.consentRecord.findFirst({ where: { userId: t.id, legalDocumentId: prov.id } });
    expect(pc?.purpose).toBe('PROVIDER_TERMS');
    await ctx.prisma.consentRecord.deleteMany({ where: { legalDocumentId: { in: [terms.id, prov.id] } } });
    await ctx.prisma.legalDocumentVersion.deleteMany({ where: { id: { in: [terms.id, prov.id] } } });
  });
});

describe('PQR: plazo legal y consulta de radicado', () => {
  it('devuelve la fecha límite y permite consultar el estado solo con el correo correcto', async () => {
    const anon = await new Client(ctx.app).init();
    const email = `pqr-${Date.now()}@prueba.test`;
    const t = await anon.post('/support/tickets', { fullName: 'Ana Pérez', email, phone: '300 111 2233', type: 'DATOS_PERSONALES', subject: 'Mis datos', message: 'Quiero saber qué datos personales míos tienen guardados.', acceptPrivacy: true });
    expect(t.status).toBe(201);
    expect(t.body.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const ok = await anon.post('/support/tickets/status', { radicado: t.body.radicado.toLowerCase(), email: email.toUpperCase() });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ radicado: t.body.radicado, status: 'OPEN', dueDate: t.body.dueDate, response: null });
    expect((await anon.post('/support/tickets/status', { radicado: t.body.radicado, email: 'otra@prueba.test' })).status).toBe(404);
  });
});
