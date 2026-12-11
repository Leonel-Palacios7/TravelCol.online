import sharp from 'sharp';
import { PaypalClient, type PaypalOrder } from '../../src/modules/payments/paypal.client';
import { renderEmail } from '../../src/modules/notifications/email-templates';
import { baseCatalog, bookingBody, Client, createProvider, createService, createTestApp, createUser, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';

/**
 * Pedido del 8-dic-2026: RNT obligatorio en hospedajes, planes por varios meses con mes de regalo,
 * ajuste manual de meses, fotos por negocio y habitación, celular obligatorio, correos de venta,
 * filtros de experiencias y PayPal (USD) en reservas.
 */
let ctx: TestCtx;
let PNG: Buffer;
let refs: { tienda: string; hotel: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const tienda = await ctx.prisma.businessCategory.upsert({ where: { slug: 'tiendas-de-barrio' }, create: { slug: 'tiendas-de-barrio', name: 'Tiendas', description: 'Prueba', icon: 'store' }, update: {} });
  const hotel = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'hoteles-y-hospedajes' }, create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true }, update: { supportsLodging: true },
  });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { tienda: tienda.id, hotel: hotel.id, destinationId: destination.id, planId: plan.id };
  PNG = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#17403c' } }).png().toBuffer();
});
afterAll(async () => ctx.close());

const negocio = (categoryId: string, extra: Record<string, unknown> = {}) => ({
  categoryId, destinationId: refs.destinationId, planId: refs.planId, name: `Negocio ${uniq()}`,
  description: 'Atención amable, buenos precios y domicilios en el casco urbano del municipio.',
  address: 'Calle 3 # 2-10', phone: '310 555 1234', acceptTerms: true, ...extra,
});

async function dueñoYAdmin() {
  const owner = await createUser(ctx.prisma);
  const admin = await createUser(ctx.prisma, 'ADMIN');
  return { owner, ownerC: await login(ctx.app, owner.email), adminC: await login(ctx.app, admin.email) };
}

async function pagarCuota(adminC: Client, businessId: string) {
  const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId, status: { in: ['PENDING', 'OVERDUE'] } } });
  const r = await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'EFECTIVO', reference: `REC-${uniq()}` });
  expect(r.status).toBe(200);
  return { inv, r };
}

describe('RNT obligatorio para hospedajes (Ley 2068 de 2020, art. 38)', () => {
  it('no se registra ni se aprueba un hotel sin RNT, y uno sin RNT no se publica', async () => {
    const { ownerC, adminC } = await dueñoYAdmin();
    expect((await ownerC.post('/me/businesses', negocio(refs.hotel))).status).toBe(400);
    expect((await ownerC.post('/me/businesses', negocio(refs.hotel, { rntNumber: 'abc' }))).status).toBe(400);
    const ok = await ownerC.post('/me/businesses', negocio(refs.hotel, { rntNumber: '98 765' }));
    expect(ok.status).toBe(201);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: ok.body.id } })).rntNumber).toBe('98765');
    // Una tienda no necesita RNT.
    expect((await ownerC.post('/me/businesses', negocio(refs.tienda))).status).toBe(201);

    // Hotel antiguo sin RNT: no se aprueba.
    await ctx.prisma.business.update({ where: { id: ok.body.id }, data: { rntNumber: null } });
    expect((await adminC.post(`/admin/businesses/${ok.body.id}/review`, { decision: 'APPROVE', notes: 'Revisado' })).status).toBe(409);
    // Y si estuviera activo sin RNT, no aparece en el directorio ni vende habitaciones.
    await ctx.prisma.business.update({ where: { id: ok.body.id }, data: { status: 'ACTIVE', paidThrough: new Date(Date.now() + 30 * 86_400_000) } });
    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${ok.body.slug}`)).status).toBe(404);
    expect((await anon.get(`/businesses/${ok.body.slug}/rooms`)).status).toBe(404);
    await ctx.prisma.business.update({ where: { id: ok.body.id }, data: { rntNumber: '98765' } });
    const pub = await anon.get(`/businesses/${ok.body.slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.rntNumber).toBe('98765');
    // Con número pero sin certificado verificado: la ficha se ve, las habitaciones no se venden.
    expect(pub.body.lodgingEnabled).toBe(false);
    expect((await anon.get(`/businesses/${ok.body.slug}/rooms`)).status).toBe(404);
  });

  it('las habitaciones se habilitan al verificar el certificado de RNT y vuelven a pendiente si cambia el número', async () => {
    const { ownerC, adminC } = await dueñoYAdmin();
    const ok = await ownerC.post('/me/businesses', negocio(refs.hotel, { rntNumber: '55555' }));
    expect(ok.status).toBe(201);
    await ctx.prisma.business.update({ where: { id: ok.body.id }, data: { status: 'ACTIVE', paidThrough: new Date(Date.now() + 30 * 86_400_000) } });
    const doc = await ctx.prisma.businessVerificationDoc.create({
      data: { businessId: ok.body.id, type: 'RNT', storageKey: `prueba/${uniq()}.pdf`, originalName: 'rnt.pdf', mimeType: 'application/pdf', sizeBytes: 1000, sha256: '0'.repeat(64) },
    });
    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${ok.body.slug}/rooms`)).status).toBe(404);
    expect((await adminC.patch(`/admin/business-verifications/${doc.id}`, { decision: 'VERIFIED' })).status).toBe(200);
    const pub = await anon.get(`/businesses/${ok.body.slug}`);
    expect(pub.body.lodgingEnabled).toBe(true);
    expect(pub.body.rntVerified).toBe(true);
    expect((await anon.get(`/businesses/${ok.body.slug}/rooms`)).status).toBe(200);

    expect((await ownerC.patch(`/me/businesses/${ok.body.id}`, { rntNumber: '66666' })).status).toBe(200);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id: ok.body.id } })).rntVerifiedAt).toBeNull();
  });
});

describe('Planes por varios meses, mes de regalo y ajuste de meses', () => {
  it('cuota de 6 meses sin descuento, +1 mes de regalo en el primer pago y correo de venta', async () => {
    const { owner, ownerC, adminC } = await dueñoYAdmin();
    const c = await ownerC.post('/me/businesses', negocio(refs.tienda, { billingMonths: 6 }));
    expect(c.status).toBe(201);
    expect((await adminC.post(`/admin/businesses/${c.body.id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: c.body.id } });
    expect(inv).toMatchObject({ months: 6, amountCop: 39_900 * 6 });

    const antes = Date.now();
    const { r } = await pagarCuota(adminC, c.body.id);
    expect(r.body).toMatchObject({ status: 'ACTIVE', bonusMonths: 1 });
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id: c.body.id } });
    const meses = (b.paidThrough!.getTime() - antes) / (30.44 * 86_400_000);
    expect(meses).toBeGreaterThan(6.8);
    expect(meses).toBeLessThan(7.2);
    expect((await ctx.prisma.businessInvoice.findUniqueOrThrow({ where: { id: inv.id } })).bonusMonths).toBe(1);

    const mail = await ctx.prisma.emailOutbox.findFirstOrThrow({ where: { toEmail: owner.email, template: 'SALE_PLAN' } });
    expect(mail.subject).toContain(inv.code);
    const { html, text } = renderEmail(mail.template, mail.subject, mail.payload, 'https://travelcol.online');
    expect(html).toContain('mes adicional');
    expect(html).toContain('#f28c38');
    expect(text).toContain(inv.code);

    // Cambiar el plazo recalcula la cuota abierta; la segunda cuota ya no trae regalo.
    await ctx.prisma.businessInvoice.create({
      data: { code: `NG-${uniq()}`, businessId: c.body.id, planId: refs.planId, periodStart: b.paidThrough!, periodEnd: new Date(b.paidThrough!.getTime() + 30 * 86_400_000), amountCop: 39_900 * 6, months: 6, dueAt: new Date(Date.now() + 5 * 86_400_000) },
    });
    expect((await ownerC.patch(`/me/businesses/${c.body.id}`, { billingMonths: 12 })).status).toBe(200);
    const abierta = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: c.body.id, status: 'PENDING' } });
    expect(abierta).toMatchObject({ months: 12, amountCop: 39_900 * 12 });
    // Segundo pago: ya sin bienvenida, pero por ser de 12 meses suma el mes del plan anual.
    expect((await pagarCuota(adminC, c.body.id)).r.body.bonusMonths).toBe(1);
    expect((await ownerC.patch(`/me/businesses/${c.body.id}`, { billingMonths: 49 })).status).toBe(400);
  });

  it('el admin suma y resta meses con motivo; el dueño no puede', async () => {
    const { ownerC, adminC } = await dueñoYAdmin();
    const c = await ownerC.post('/me/businesses', negocio(refs.tienda));
    await adminC.post(`/admin/businesses/${c.body.id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' });
    await pagarCuota(adminC, c.body.id);
    const inicial = (await ctx.prisma.business.findUniqueOrThrow({ where: { id: c.body.id } })).paidThrough!;

    expect((await ownerC.post(`/admin/businesses/${c.body.id}/months`, { months: 5, reason: 'Me lo regalo' })).status).toBe(403);
    expect((await adminC.post(`/admin/businesses/${c.body.id}/months`, { months: 0, reason: 'Nada' })).status).toBe(400);
    const mas = await adminC.post(`/admin/businesses/${c.body.id}/months`, { months: 3, reason: 'Cortesía por apertura' });
    expect(mas.status).toBe(200);
    const menos = await adminC.post(`/admin/businesses/${c.body.id}/months`, { months: -1, reason: 'Corrección: se sumó de más' });
    expect(menos.status).toBe(200);
    const final = new Date(menos.body.paidThrough);
    const diff = (final.getTime() - inicial.getTime()) / (30.44 * 86_400_000);
    expect(diff).toBeGreaterThan(1.9);
    expect(diff).toBeLessThan(2.1);
    const hist = await adminC.get(`/admin/businesses/${c.body.id}/months`);
    expect(hist.body.map((h: { months: number }) => h.months)).toEqual([-1, 3]);

    // Restar más de lo pagado lo desactiva.
    const fuera = await adminC.post(`/admin/businesses/${c.body.id}/months`, { months: -12, reason: 'Pago reversado por el banco' });
    expect(fuera.body.status).toBe('SUSPENDED');
  });
});

describe('Fotos por negocio y por habitación', () => {
  it('el dueño sube, ordena y borra fotos; la ficha pública las muestra', async () => {
    const { owner, ownerC } = await dueñoYAdmin();
    const b = await ctx.prisma.business.create({
      data: {
        ownerId: owner.id, slug: `f-${uniq()}`, name: 'Hotel Fotos', categoryId: refs.hotel, destinationId: refs.destinationId, planId: refs.planId, rntNumber: '55555', rntVerifiedAt: new Date(),
        description: 'Hotel de prueba con piscina.', address: 'Vereda 2', phone: '+573105551234', status: 'ACTIVE', paidThrough: new Date(Date.now() + 30 * 86_400_000),
      },
    });
    const up = await ownerC.agent.post(`/api/v1/me/businesses/${b.id}/media`).set('X-CSRF-Token', ownerC.csrf)
      .attach('photos', PNG, { filename: 'fachada.png', contentType: 'image/png' })
      .attach('photos', PNG, { filename: 'piscina.png', contentType: 'image/png' });
    expect(up.status).toBe(201);
    expect(up.body).toHaveLength(2);
    const cover = await ownerC.put(`/me/businesses/${b.id}/media/${up.body[1].id}/cover`);
    expect(cover.body[0].id).toBe(up.body[1].id);
    const bad = await ownerC.agent.post(`/api/v1/me/businesses/${b.id}/media`).set('X-CSRF-Token', ownerC.csrf)
      .attach('photos', Buffer.from('<svg onload=alert(1)>'.repeat(4)), { filename: 'x.png', contentType: 'image/png' });
    expect(bad.status).toBe(400);
    // Otro usuario no puede tocar las fotos.
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await otro.delete(`/me/businesses/${b.id}/media/${up.body[0].id}`)).status).toBe(404);

    const anon = await new Client(ctx.app).init();
    const pub = await anon.get(`/businesses/${b.slug}`);
    expect(pub.body.photos).toHaveLength(2);
    expect(pub.body.cover.id).toBe(up.body[1].id);
    expect((await anon.get(pub.body.cover.url.replace('/api/v1', ''))).status).toBe(200);

    // Habitación con fotos.
    const room = (await ownerC.post(`/me/businesses/${b.id}/rooms`, { name: 'Doble', description: 'Habitación doble con baño privado y vista.', maxGuests: 2, beds: '1 doble', units: 1, basePriceCop: 120_000, amenities: [] })).body;
    const rup = await ownerC.agent.post(`/api/v1/me/businesses/${b.id}/rooms/${room.id}/media`).set('X-CSRF-Token', ownerC.csrf)
      .attach('photos', PNG, { filename: 'cama.png', contentType: 'image/png' });
    expect(rup.status).toBe(201);
    const rooms = await anon.get(`/businesses/${b.slug}/rooms`);
    expect(rooms.body.rooms[0].photos).toHaveLength(1);

    expect((await ownerC.delete(`/me/businesses/${b.id}/media/${up.body[0].id}`)).body).toHaveLength(1);
  });
});

describe('Celular obligatorio', () => {
  it('registro y contacto exigen celular; el perfil lo cambia pero no lo borra', async () => {
    const anon = await new Client(ctx.app).init();
    const email = `cel-${uniq()}@prueba.test`;
    expect((await anon.post('/auth/register', { fullName: 'Sin Celular', email, password: 'Segura-12345', acceptTerms: true })).status).toBe(400);
    expect((await anon.post('/support/tickets', { fullName: 'Ana Pérez', email, type: 'PETICION', subject: 'Consulta general', message: 'Quisiera saber cómo publicar mi negocio en el directorio.', acceptPrivacy: true })).status).toBe(400);
    const t = await anon.post('/support/tickets', { fullName: 'Ana Pérez', email, phone: '300 111 2233', type: 'PETICION', subject: 'Consulta general', message: 'Quisiera saber cómo publicar mi negocio en el directorio.', acceptPrivacy: true });
    expect(t.status).toBe(201);
    expect((await ctx.prisma.supportTicket.findUniqueOrThrow({ where: { radicado: t.body.radicado } })).phone).toBe('3001112233');

    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    expect((await c.patch('/users/me', { phone: '3209998877' })).status).toBe(200);
    expect((await c.patch('/users/me', { phone: null })).status).toBe(400);
  });
});

describe('Filtros de experiencias', () => {
  it('duración, oferta, apta para niños y cancelación', async () => {
    const { provider } = await createProvider(ctx.prisma);
    const { service: corta } = await createService(ctx.prisma, provider.id, { policy: 'FLEXIBLE' });
    const { service: larga } = await createService(ctx.prisma, provider.id, { policy: 'STRICT' });
    await ctx.prisma.tourismService.update({ where: { id: larga.id }, data: { durationMinutes: 480, minAge: 16, promoPercent: 20, promoEndsAt: new Date(Date.now() + 5 * 86_400_000) } });
    const anon = await new Client(ctx.app).init();
    const ids = async (q: string) => ((await anon.get(`/services?pageSize=48&${q}`)).body.items as Array<{ id: string }>).map((s) => s.id);
    expect(await ids('duration=corta')).toContain(corta.id);
    expect(await ids('duration=corta')).not.toContain(larga.id);
    expect(await ids('duration=dia-completo')).toContain(larga.id);
    expect(await ids('offer=1')).toContain(larga.id);
    expect(await ids('offer=1')).not.toContain(corta.id);
    expect(await ids('family=1')).not.toContain(larga.id);
    expect(await ids('cancellation=FLEXIBLE')).toContain(corta.id);
    expect(await ids('cancellation=FLEXIBLE')).not.toContain(larga.id);
    expect((await anon.get('/services?sort=rating')).status).toBe(200);
    expect((await anon.get('/services?duration=eterna')).status).toBe(400);
  });
});

describe('Correo de venta y PayPal en reservas', () => {
  it('reserva pagada con Wompi encola el correo de venta con la marca y los datos de la compra', async () => {
    const { provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id);
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const b = await c.post('/bookings', bookingBody(slot.id, 2));
    const co = await c.post(`/bookings/${b.body.id}/checkout`);
    await sendWebhook(ctx.app, wompiEvent({ id: `tx-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: Number(co.body.params['amount-in-cents']) }));
    const mail = await ctx.prisma.emailOutbox.findFirstOrThrow({ where: { toEmail: u.email, template: 'SALE_EXPERIENCE' } });
    const { html } = renderEmail(mail.template, mail.subject, mail.payload, 'https://travelcol.online');
    expect(html).toContain(b.body.code);
    expect(html).toContain('Punto de encuentro');
    expect(html).toContain('$100.000');
  });

  it('PayPal: crea la orden en USD, captura al volver y confirma la reserva una sola vez', async () => {
    const paypal = ctx.app.get(PaypalClient);
    const { provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id, { priceCop: 50_000 });
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const b = await c.post('/bookings', bookingBody(slot.id, 2)); // 100.000 COP

    const orderId = `ORDER${uniq().toUpperCase().replace(/-/g, '')}`;
    let referencia = '';
    jest.spyOn(paypal, 'createOrder').mockImplementation(async (input) => {
      referencia = input.reference;
      expect(input.amountUsd).toBe('25.00'); // 100.000 / 4.000
      return { id: orderId, status: 'PAYER_ACTION_REQUIRED', links: [{ rel: 'payer-action', href: `https://www.sandbox.paypal.com/checkoutnow?token=${orderId}` }] };
    });
    const capturada = (valor: string): PaypalOrder => ({
      id: orderId, status: 'COMPLETED',
      purchase_units: [{ reference_id: referencia, custom_id: referencia, payments: { captures: [{ id: 'CAP1', status: 'COMPLETED', custom_id: referencia, amount: { currency_code: 'USD', value: valor } }] } }],
    });
    const capture = jest.spyOn(paypal, 'captureOrder').mockImplementation(async () => capturada('25.00'));

    const o = await c.agent.post('/api/v1/payments/paypal/orders').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', `k-${uniq()}`).send({ tipo: 'experiencia', reservaId: b.body.id });
    expect(o.status).toBe(201);
    expect(o.body).toMatchObject({ orderId, amountUsd: '25.00', copPerUsd: 4000 });
    expect(o.body.approveUrl).toMatch(/^https:\/\/www\.sandbox\.paypal\.com\//);

    // Otro usuario no puede capturar la orden ajena.
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await otro.post('/payments/paypal/capture', { orderId })).status).toBe(404);

    const cap = await c.post('/payments/paypal/capture', { orderId });
    expect(cap.status).toBe(200);
    expect(cap.body.status).toBe('APPROVED');
    const booking = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: b.body.id } });
    expect(booking.status).toBe('CONFIRMED');
    const pago = await ctx.prisma.payment.findFirstOrThrow({ where: { bookingId: b.body.id, provider: 'PAYPAL' } });
    expect(pago).toMatchObject({ status: 'APPROVED', currency: 'USD', amountInCents: 2500n });
    // Reintento: no duplica nada.
    expect((await c.post('/payments/paypal/capture', { orderId })).body.status).toBe('APPROVED');
    expect(await ctx.prisma.emailOutbox.count({ where: { toEmail: u.email, template: 'SALE_EXPERIENCE' } })).toBe(1);
    const mail = await ctx.prisma.emailOutbox.findFirstOrThrow({ where: { toEmail: u.email, template: 'SALE_EXPERIENCE' } });
    expect(renderEmail(mail.template, mail.subject, mail.payload, 'https://travelcol.online').html).toContain('US$25.00');
    capture.mockRestore();
  });

  it('PayPal: si el importe capturado no coincide, no se confirma la reserva', async () => {
    const paypal = ctx.app.get(PaypalClient);
    const { provider } = await createProvider(ctx.prisma);
    const { slot } = await createService(ctx.prisma, provider.id, { priceCop: 50_000 });
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const b = await c.post('/bookings', bookingBody(slot.id, 2));
    const orderId = `ORDER${uniq().toUpperCase().replace(/-/g, '')}`;
    let referencia = '';
    jest.spyOn(paypal, 'createOrder').mockImplementation(async (input) => {
      referencia = input.reference;
      return { id: orderId, status: 'PAYER_ACTION_REQUIRED', links: [{ rel: 'payer-action', href: `https://www.sandbox.paypal.com/checkoutnow?token=${orderId}` }] };
    });
    jest.spyOn(paypal, 'captureOrder').mockImplementation(async () => ({
      id: orderId, status: 'COMPLETED',
      purchase_units: [{ custom_id: referencia, payments: { captures: [{ id: 'CAP2', status: 'COMPLETED', custom_id: referencia, amount: { currency_code: 'USD', value: '1.00' } }] } }],
    }));
    await c.agent.post('/api/v1/payments/paypal/orders').set('X-CSRF-Token', c.csrf).set('Idempotency-Key', `k-${uniq()}`).send({ tipo: 'experiencia', reservaId: b.body.id });
    await c.post('/payments/paypal/capture', { orderId });
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: b.body.id } })).status).toBe('PENDING_PAYMENT');
  });
});
