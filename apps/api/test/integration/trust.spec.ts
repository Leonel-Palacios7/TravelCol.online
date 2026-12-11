import { addDays, todayInBogota } from '@travelcol/contracts';
import { TrustService } from '../../src/modules/businesses/trust.service';
import { LodgingService } from '../../src/modules/businesses/lodging.service';
import { baseCatalog, Client, createUser, createTestApp, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';

let ctx: TestCtx;
let refs: { hotelCat: string; shopCat: string; destinationId: string; planId: string };
const PDF = Buffer.from('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF');
const d = (n: number) => addDays(todayInBogota(), n);

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const hotel = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'hoteles-y-hospedajes' },
    create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true },
    update: { supportsLodging: true },
  });
  const shop = await ctx.prisma.businessCategory.create({ data: { slug: `tienda-${uniq()}`, name: 'Tiendas prueba', description: 'Prueba', icon: 'shop' } });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { hotelCat: hotel.id, shopCat: shop.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

async function negocio(categoryId = refs.shopCat) {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `n-${uniq()}`, name: `Negocio ${uniq()}`, categoryId, destinationId: refs.destinationId, planId: refs.planId, rntNumber: categoryId === refs.hotelCat ? '12345' : null, rntVerifiedAt: categoryId === refs.hotelCat ? new Date() : null,
      description: 'Negocio de prueba con buena atención y precios justos.', address: 'Calle 1', phone: '+573105551234',
      status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000),
    },
  });
  return { b, owner, ownerC: await login(ctx.app, owner.email) };
}

async function viajero(verified = true) {
  const u = await createUser(ctx.prisma, 'TOURIST', { verified });
  return { u, c: await login(ctx.app, u.email) };
}

describe('Mensajes entre viajeros y negocios', () => {
  it('conversa, marca leídos, avisa una vez por tanda y el dueño puede bloquear', async () => {
    const { b, owner, ownerC } = await negocio();
    const { u, c } = await viajero();

    // Reglas de entrada: sin sesión, sin correo verificado, al propio negocio o vacío → rechazado.
    const anon = await new Client(ctx.app).init();
    expect((await anon.post(`/businesses/${b.id}/messages`, { body: 'Hola' })).status).toBe(401);
    expect((await (await viajero(false)).c.post(`/businesses/${b.id}/messages`, { body: 'Hola' })).status).toBe(403);
    expect((await ownerC.post(`/businesses/${b.id}/messages`, { body: 'Hola' })).status).toBe(403);
    expect((await c.post(`/businesses/${b.id}/messages`, { body: '   ' })).status).toBe(400);
    expect((await c.post(`/businesses/${b.id}/messages`, { body: 'x'.repeat(2001) })).status).toBe(400);

    const m1 = await c.post(`/businesses/${b.id}/messages`, { body: '¿Tienen domicilio a la vereda Bagazal?' });
    expect(m1.status).toBe(201);
    const convId = m1.body.conversationId as string;
    expect((await c.get(`/businesses/${b.id}/conversation`)).body.id).toBe(convId);
    // Segundo mensaje antes de que el dueño lea: misma conversación, sin segundo aviso.
    const m2 = await c.post(`/businesses/${b.id}/messages`, { body: 'Mira mi lista en https://ejemplo.test/lista' });
    expect(m2.body.conversationId).toBe(convId);
    expect(m2.body.message.hasLink).toBe(true);
    expect(await ctx.prisma.notification.count({ where: { userId: owner.id, type: 'BUSINESS_MESSAGE' } })).toBe(1);
    expect(await ctx.prisma.emailOutbox.count({ where: { toEmail: owner.email, template: 'business-message' } })).toBe(1);

    // Bandeja del dueño: no leída, con nombre corto del viajero (sin correo).
    expect((await ownerC.get('/me/conversations/unread-count')).body.unread).toBe(1);
    const inbox = await ownerC.get('/me/conversations?como=negocio');
    expect(inbox.body.items[0]).toMatchObject({ id: convId, unread: true, title: 'Usuario T.' });
    expect(JSON.stringify(inbox.body)).not.toContain(u.email);

    // Un tercero no ve ni escribe en la conversación.
    const otro = await viajero();
    expect((await otro.c.get(`/me/conversations/${convId}`)).status).toBe(404);
    expect((await otro.c.post(`/me/conversations/${convId}/messages`, { body: 'Hola' })).status).toBe(404);

    // El dueño abre (queda leída), responde y el viajero recibe un aviso.
    const thread = await ownerC.get(`/me/conversations/${convId}`);
    expect(thread.body).toMatchObject({ role: 'negocio', counterpart: 'Usuario T.' });
    expect(thread.body.messages.map((m: { mine: boolean }) => m.mine)).toEqual([false, false]);
    expect((await ownerC.get('/me/conversations/unread-count')).body.unread).toBe(0);
    expect((await ownerC.post(`/me/conversations/${convId}/messages`, { body: 'Sí, cobramos $3.000 el domicilio.' })).status).toBe(201);
    expect(await ctx.prisma.notification.count({ where: { userId: u.id, type: 'BUSINESS_MESSAGE' } })).toBe(1);
    expect((await c.get('/me/conversations?como=viajero')).body.items[0]).toMatchObject({ title: b.name, unread: true });
    expect((await c.get(`/me/conversations/${convId}`)).body.messages.at(-1)).toMatchObject({ mine: false, body: 'Sí, cobramos $3.000 el domicilio.' });

    // Bloqueo: solo el dueño; el viajero ya no puede escribir.
    expect((await c.put(`/me/conversations/${convId}/block`, { blocked: true })).status).toBe(404);
    expect((await ownerC.put(`/me/conversations/${convId}/block`, { blocked: true })).status).toBe(200);
    expect((await c.post(`/me/conversations/${convId}/messages`, { body: 'Hola?' })).status).toBe(403);
    expect((await c.post(`/businesses/${b.id}/messages`, { body: 'Hola?' })).status).toBe(403);
  });

  it('tiempo y tasa de respuesta: se publican desde 3 conversaciones', async () => {
    const { b, ownerC } = await negocio();
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const { c } = await viajero();
      ids.push((await c.post(`/businesses/${b.id}/messages`, { body: `Consulta ${i}` })).body.conversationId);
    }
    // Primer mensaje hace 2 h, 3 h y 30 h; el negocio responde las dos primeras ahora y deja la tercera sin respuesta.
    const hace = (h: number) => new Date(Date.now() - h * 3_600_000);
    await ctx.prisma.businessConversation.update({ where: { id: ids[0]! }, data: { firstTravelerMessageAt: hace(2) } });
    await ctx.prisma.businessConversation.update({ where: { id: ids[1]! }, data: { firstTravelerMessageAt: hace(3) } });
    await ctx.prisma.businessConversation.update({ where: { id: ids[2]! }, data: { firstTravelerMessageAt: hace(30) } });
    await ownerC.post(`/me/conversations/${ids[0]}/messages`, { body: 'Hola' });
    await ownerC.post(`/me/conversations/${ids[1]}/messages`, { body: 'Hola' });
    await ctx.app.get(TrustService).recalcAllResponses();
    const pub = (await (await new Client(ctx.app).init()).get(`/businesses/${b.slug}`)).body;
    expect(pub.responseRate).toBe(67);
    expect(pub.responseMinutes).toBeGreaterThanOrEqual(149);
    expect(pub.responseMinutes).toBeLessThanOrEqual(151);
  });
});

describe('Verificación y reportes', () => {
  it('el dueño sube un documento privado y la administración lo verifica; el sello sale en la ficha y el filtro', async () => {
    const { b, owner, ownerC } = await negocio();
    const up = (c: Client, type: string) =>
      c.agent.post(`/api/v1/me/businesses/${b.id}/verification`).set('X-CSRF-Token', c.csrf).field('type', type).attach('file', PDF, { filename: 'rut.pdf', contentType: 'application/pdf' });
    const ajeno = await viajero();
    expect((await up(ajeno.c, 'RUT')).status).toBe(404);
    expect((await up(ownerC, 'PASAPORTE')).status).toBe(400);
    // Solo PDF: una foto del RUT se rechaza.
    const foto = await ownerC.agent.post(`/api/v1/me/businesses/${b.id}/verification`).set('X-CSRF-Token', ownerC.csrf).field('type', 'RUT')
      .attach('file', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]), { filename: 'rut.jpg', contentType: 'image/jpeg' });
    expect(foto.status).toBe(400);
    const r = await up(ownerC, 'RUT');
    expect(r.status).toBe(201);
    // El archivo es privado: el dueño lo descarga, un tercero no.
    expect((await ownerC.get(`/me/businesses/${b.id}/verification/${r.body.id}/file`)).status).toBe(200);
    expect((await ajeno.c.get(`/me/businesses/${b.id}/verification/${r.body.id}/file`)).status).toBe(404);

    const sup = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    const cola = await sup.get('/admin/business-verifications?status=PENDING');
    expect(cola.body.items.some((i: { id: string }) => i.id === r.body.id)).toBe(true);
    expect((await sup.get(`/admin/business-verifications/${r.body.id}/file`)).status).toBe(200);
    expect(await ctx.prisma.auditLog.count({ where: { action: 'BUSINESS_VERIFICATION_DOC_ACCESSED', entityId: r.body.id } })).toBe(1);
    expect((await sup.patch(`/admin/business-verifications/${r.body.id}`, { decision: 'REJECTED' })).status).toBe(400);
    expect((await sup.patch(`/admin/business-verifications/${r.body.id}`, { decision: 'VERIFIED' })).status).toBe(200);
    expect((await sup.patch(`/admin/business-verifications/${r.body.id}`, { decision: 'VERIFIED' })).status).toBe(409);
    expect(await ctx.prisma.notification.count({ where: { userId: owner.id, type: 'BUSINESS_VERIFICATION' } })).toBe(1);

    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${b.slug}`)).body.verified).toBe(true);
    const lista = await anon.get('/businesses?verificado=1&pageSize=48');
    expect(lista.body.items.map((i: { id: string }) => i.id)).toContain(b.id);
    expect(lista.body.items.every((i: { verified: boolean }) => i.verified)).toBe(true);

    // Solo ADMIN retira el sello.
    expect((await sup.post(`/admin/businesses/${b.id}/verification/revoke`, { reason: 'Documento vencido' })).status).toBe(403);
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.post(`/admin/businesses/${b.id}/verification/revoke`, { reason: 'Documento vencido' })).status).toBe(200);
    expect((await anon.get(`/businesses/${b.slug}`)).body.verified).toBe(false);
  });

  it('un usuario reporta un negocio una vez; la administración lo resuelve y le avisa', async () => {
    const { b, ownerC } = await negocio();
    const { u, c } = await viajero();
    expect((await ownerC.post(`/businesses/${b.id}/reports`, { reason: 'FRAUD', details: 'Me reporto a mí mismo por error' })).status).toBe(403);
    expect((await c.post(`/businesses/${b.id}/reports`, { reason: 'FRAUD', details: 'corto' })).status).toBe(400);
    const rep = await c.post(`/businesses/${b.id}/reports`, { reason: 'OVERCHARGE', details: 'Cobraron el doble del precio publicado en la ficha.' });
    expect(rep.status).toBe(201);
    expect((await c.post(`/businesses/${b.id}/reports`, { reason: 'FRAUD', details: 'Otro reporte sobre el mismo negocio.' })).status).toBe(409);

    const sup = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    const cola = (await sup.get('/admin/business-reports?status=OPEN')).body;
    const item = cola.items.find((i: { id: string }) => i.id === rep.body.id);
    expect(item).toMatchObject({ reason: 'OVERCHARGE', business: { id: b.id, openReports: 1 } });
    expect((await c.get('/admin/business-reports')).status).toBe(403);
    expect((await sup.patch(`/admin/business-reports/${rep.body.id}`, { status: 'RESOLVED', note: 'Hablamos con el negocio y corrigió los precios.' })).status).toBe(200);
    expect((await sup.patch(`/admin/business-reports/${rep.body.id}`, { status: 'DISMISSED', note: 'Otra vez' })).status).toBe(409);
    expect(await ctx.prisma.notification.count({ where: { userId: u.id, type: 'BUSINESS_REPORT' } })).toBe(1);
    // Resuelto el anterior, puede volver a reportar.
    expect((await c.post(`/businesses/${b.id}/reports`, { reason: 'WRONG_INFO', details: 'El horario publicado no coincide con el real.' })).status).toBe(201);
  });
});

describe('Hospedaje: cancelación según la política del hotel, sello en reseñas y filtro por fechas', () => {
  async function reservaPagada(policy: 'FLEXIBLE' | 'MODERATE' | 'STRICT', checkIn: string, checkOut: string) {
    const h = await negocio(refs.hotelCat);
    expect((await h.ownerC.put(`/me/businesses/${h.b.id}/lodging-policy`, { policy })).body.policy).toBe(policy);
    const room = (await h.ownerC.post(`/me/businesses/${h.b.id}/rooms`, {
      name: 'Doble', description: 'Habitación con baño privado y agua caliente para dos.', maxGuests: 2, beds: '1 doble', units: 1, basePriceCop: 100_000, amenities: [],
    })).body;
    const g = await viajero();
    const bk = (await g.c.post('/lodging-bookings', { roomId: room.id, checkIn, checkOut, guests: 2, contactPhone: '3105551234' })).body;
    expect(bk.cancellationPolicy).toBe(policy);
    const co = (await g.c.post(`/me/lodging-bookings/${bk.id}/checkout`)).body;
    await sendWebhook(ctx.app, wompiEvent({ id: `tx-${uniq()}`, reference: co.reference, status: 'APPROVED', amount_in_cents: bk.totalCop * 100 }));
    return { ...h, room, g, bk };
  }

  it('Moderada con más de 72 h: reembolso del 100 %, libera noches y no queda nada por liquidar', async () => {
    const { b, room, g, bk } = await reservaPagada('MODERATE', d(20), d(22));
    expect((await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } })).status).toBe('CONFIRMED');
    // La ficha muestra la política antes de pagar.
    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${b.slug}/rooms`)).body.cancellation.policy).toBe('MODERATE');
    expect((await g.c.get('/me/lodging-bookings')).body[0].cancelQuote).toEqual({ refundPercent: 100, refundCop: 200_000 });

    const r = await g.c.post(`/me/lodging-bookings/${bk.id}/cancel`, { reason: 'Cambio de planes' });
    expect(r.body).toMatchObject({ refundPercent: 100, refundCop: 200_000 });
    const row = await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } });
    expect(row).toMatchObject({ status: 'CANCELLED', refundStatus: 'REQUESTED', refundCop: 200_000, payoutStatus: 'NOT_DUE' });
    expect(await ctx.prisma.lodgingNight.count({ where: { roomId: room.id, reservedUnits: { gt: 0 } } })).toBe(0);

    // Admin registra el reembolso hecho en Wompi.
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.get('/admin/lodging-bookings?refund=REQUESTED')).body.some((x: { id: string }) => x.id === bk.id)).toBe(true);
    expect((await admin.post(`/admin/lodging-bookings/${bk.id}/refund`, { reference: 'WOMPI-RF-1' })).status).toBe(200);
    expect((await admin.post(`/admin/lodging-bookings/${bk.id}/refund`, { reference: 'WOMPI-RF-1' })).status).toBe(409);
    expect((await g.c.get('/me/lodging-bookings')).body[0].refund).toMatchObject({ status: 'EXECUTED', cop: 200_000 });
  });

  it('Estricta con menos de 7 días: sin reembolso y el hotel recibe el total menos comisión y Wompi', async () => {
    const { bk, g } = await reservaPagada('STRICT', d(3), d(4));
    const r = await g.c.post(`/me/lodging-bookings/${bk.id}/cancel`);
    expect(r.body).toMatchObject({ refundPercent: 0, refundCop: 0 });
    const row = await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } });
    expect(row).toMatchObject({ status: 'CANCELLED', refundStatus: null, payoutStatus: 'PENDING' });
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const po = await admin.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 3_500, reference: 'TRF-9' });
    expect(po.body.payoutCop).toBe(88_500);
  });

  it('Moderada entre 72 y 24 h: 50 %; el hotel recibe la otra mitad menos comisión y Wompi', async () => {
    const { bk, g } = await reservaPagada('MODERATE', d(2), d(4));
    // Llegada en 2 días a las 15:00: entre 24 y 72 horas salvo justo después de la medianoche.
    const svc = ctx.app.get(LodgingService);
    const now = new Date(new Date(`${d(2)}T20:00:00Z`).getTime() - 48 * 3_600_000);
    const r = await svc.cancelMine(g.u.id, bk.id, undefined, now);
    expect(r).toMatchObject({ refundPercent: 50, refundCop: 100_000 });
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 150_000, reference: 'X' })).status).toBe(400);
    expect((await admin.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 7_000, reference: 'TRF-10' })).body.payoutCop).toBe(85_000);
  });

  it('reseña con sello "Se hospedó aquí" y el directorio filtra hoteles con cupo en las fechas', async () => {
    const { b, room, g, bk, ownerC } = await reservaPagada('FLEXIBLE', d(1), d(3));
    // La estadía ya empezó (se simula moviendo la llegada a hoy-1).
    await ctx.prisma.lodgingBooking.update({ where: { id: bk.id }, data: { checkIn: new Date(`${d(-1)}T00:00:00Z`) } });
    await g.c.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', g.c.csrf).field('rating', '5').field('comment', 'Hermoso lugar, la piscina impecable y el desayuno delicioso.');
    const otro = await viajero();
    await otro.c.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', otro.c.csrf).field('rating', '4').field('comment', 'Pasé a conocer y me atendieron muy amablemente.');
    const rev = (await (await new Client(ctx.app).init()).get(`/businesses/${b.slug}/reviews`)).body.items;
    expect(rev.find((x: { rating: number }) => x.rating === 5).stayed).toBe(true);
    expect(rev.find((x: { rating: number }) => x.rating === 4).stayed).toBe(false);

    // Noche d(40) cerrada: no aparece para esas fechas; sí para otras.
    await ownerC.put(`/me/businesses/${b.id}/rooms/${room.id}/calendar`, { from: d(40), to: d(40), closed: true });
    const anon = await new Client(ctx.app).init();
    const ids = async (qs: string) => (await anon.get(`/businesses?pageSize=48&${qs}`)).body.items.map((i: { id: string }) => i.id);
    expect(await ids(`llegada=${d(40)}&salida=${d(41)}`)).not.toContain(b.id);
    expect(await ids(`llegada=${d(41)}&salida=${d(43)}&huespedes=2`)).toContain(b.id);
    expect(await ids(`llegada=${d(41)}&salida=${d(43)}&huespedes=3`)).not.toContain(b.id);
    expect((await anon.get(`/businesses?llegada=${d(41)}`)).status).toBe(400);
  });
});
