<<<<<<< HEAD
import { semanasDeTemporada, todayInBogota, addDays } from '@travelcol/contracts';
import { baseCatalog, Client, createTestApp, createUser, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';
=======
import { todayInBogota } from '@travelcol/contracts';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';
>>>>>>> origin/main

/** Extras a la carta: impulso de temporada (vitrina) y evento destacado, con pago registrado por la administración. */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'panaderias' }, create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'bread' }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'gratis' },
    create: { slug: 'gratis', name: 'Gratis', description: 'Prueba', priceCop: 0, maxPhotos: 3, statsEnabled: false, linksEnabled: false },
    update: {},
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: gratis.id };
});
afterAll(async () => ctx.close());

async function negocio(status: 'ACTIVE' | 'PENDING_REVIEW' = 'ACTIVE') {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `extra-${uniq()}`, name: `Panadería ${uniq()}`, ...refs,
      description: 'Pan francés, almojábanas y pandeyucas recién horneados cada mañana.', address: 'Calle 3 # 2-10', phone: '3105557777', status,
    },
  });
  return { owner, b, c: await login(ctx.app, owner.email) };
}

async function evento(userId: string, status: 'PUBLISHED' | 'PENDING' = 'PUBLISHED', dias = 5) {
  const inicio = new Date(Date.now() + dias * 86_400_000);
  return ctx.prisma.event.create({
    data: {
      slug: `evento-${uniq()}`, title: `Festival ${uniq()}`, description: 'Música, comida típica y desfile por el parque principal.', category: 'FIESTA',
      destinationId: refs.destinationId, venue: 'Parque principal', startsAt: inicio, endsAt: new Date(inicio.getTime() + 6 * 3_600_000),
      organizerName: 'Organizador', organizerWhatsapp: '3105550000', status, submittedById: userId,
    },
  });
}

describe('Extras a la carta', () => {
  it('precios públicos: impulso $40.000 por semana y evento destacado $20.000', async () => {
    const anon = await new Client(ctx.app).init();
    const r = await anon.get('/extras/precios');
<<<<<<< HEAD
    expect(r.body).toEqual({
      IMPULSO_TEMPORADA: { priceCop: 40_000, porSemana: true }, EVENTO_DESTACADO: { priceCop: 20_000, porSemana: false },
      VITRINA_INICIO: { priceCop: 60_000, porSemana: true }, VITRINA_CALENDARIO: { priceCop: 35_000, porSemana: true }, cupos: 4,
    });
=======
    expect(r.body).toEqual({ IMPULSO_TEMPORADA: { priceCop: 40_000, porSemana: true }, EVENTO_DESTACADO: { priceCop: 20_000, porSemana: false } });
>>>>>>> origin/main
  });

  it('impulso de temporada: solicitud → pago → aparece en la vitrina del inicio y del municipio', async () => {
    const { owner, b, c } = await negocio();
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const anon = await new Client(ctx.app).init();

    const r = await c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: todayInBogota(), weeks: 2 });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ code: expect.stringMatching(/^EX-[0-9A-F]{6}$/), status: 'PENDING_PAYMENT', priceCop: 80_000, weeks: 2, business: { id: b.id } });
    expect(await ctx.prisma.notification.findFirst({ where: { userId: owner.id, type: 'PROMO_EXTRA_CREATED' } })).not.toBeNull();
    // Sin pago no sale en la vitrina, y no se duplica.
<<<<<<< HEAD
    expect((await anon.get('/extras/vitrina?destination=villeta')).body.some((x: { id: string }) => x.id === b.id)).toBe(false);
=======
    expect((await anon.get('/extras/vitrina')).body.some((x: { id: string }) => x.id === b.id)).toBe(false);
>>>>>>> origin/main
    expect((await c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: todayInBogota(), weeks: 1 })).status).toBe(409);

    const p = await admin.post(`/admin/extras/${r.body.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-EX-1' });
    expect(p.status).toBe(200);
    expect(p.body.status).toBe('PAID');
    // Se pagó después de la medianoche del día de inicio: las 2 semanas cuentan desde el pago.
    expect(new Date(p.body.endsAt).getTime() - new Date(p.body.startsAt).getTime()).toBe(14 * 86_400_000);
    expect((await admin.post(`/admin/extras/${r.body.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-EX-1' })).status).toBe(409);

<<<<<<< HEAD
    // El impulso sale en la guía del municipio y primero en el directorio con «Patrocinado».
    const lista = await anon.get('/businesses?destination=villeta&category=panaderias');
    expect((await anon.get(`/businesses?destination=villeta&q=${encodeURIComponent(b.name)}&orden=nombre`)).body.items.find((x: { id: string }) => x.id === b.id)).toMatchObject({ sponsored: false });
    expect((await anon.get('/businesses?destination=villeta&category=panaderias&orden=nombre')).body.items.find((x: { id: string }) => x.id === b.id)?.sponsored).toBe(false);
=======
    expect((await anon.get('/extras/vitrina')).body.some((x: { id: string }) => x.id === b.id)).toBe(true);
>>>>>>> origin/main
    expect((await anon.get('/extras/vitrina?destination=villeta')).body.some((x: { id: string }) => x.id === b.id)).toBe(true);
    expect((await anon.get('/extras/vitrina?destination=sasaima')).body.some((x: { id: string }) => x.id === b.id)).toBe(false);
    // Pagado ya no lo cancela el negocio.
    expect((await c.post(`/me/extras/${r.body.id}/cancel`, {})).status).toBe(409);
    expect((await c.get('/me/extras')).body[0]).toMatchObject({ id: r.body.id, status: 'PAID' });
  });

  it('evento destacado: va primero en la agenda con featured=true', async () => {
    const autor = await createUser(ctx.prisma);
    const c = await login(ctx.app, autor.email);
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const anon = await new Client(ctx.app).init();
    const e = await evento(autor.id, 'PUBLISHED', 40);

    const r = await c.post('/me/extras', { type: 'EVENTO_DESTACADO', eventId: e.id });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ priceCop: 20_000, event: { id: e.id } });
    expect((await admin.post(`/admin/extras/${r.body.id}/pay`, { method: 'OTRO', reference: 'Nequi 123' })).status).toBe(200);

    const lista = await anon.get('/events?destination=villeta');
    expect(lista.body.items[0]).toMatchObject({ id: e.id, featured: true });
    expect((await anon.get(`/events/${e.slug}`)).body.featured).toBe(true);
  });

  it('reglas: negocio publicado, fecha no pasada, evento publicado y propio; permisos de administración', async () => {
    const { b, c } = await negocio();
    const pendiente = await negocio('PENDING_REVIEW');
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const soporte = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);

    expect((await pendiente.c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: pendiente.b.id, startDate: todayInBogota(), weeks: 1 })).status).toBe(409);
    expect((await otro.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: todayInBogota(), weeks: 1 })).status).toBe(404);
    expect((await c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: '2020-01-01', weeks: 1 })).status).toBe(400);
    expect((await c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: todayInBogota(), weeks: 9 })).status).toBe(400);

    const autor = await createUser(ctx.prisma);
    const ca = await login(ctx.app, autor.email);
    const sinPublicar = await evento(autor.id, 'PENDING');
    expect((await ca.post('/me/extras', { type: 'EVENTO_DESTACADO', eventId: sinPublicar.id })).status).toBe(409);
    const ajeno = await evento(autor.id);
    expect((await c.post('/me/extras', { type: 'EVENTO_DESTACADO', eventId: ajeno.id })).status).toBe(404);

    const r = await c.post('/me/extras', { type: 'IMPULSO_TEMPORADA', businessId: b.id, startDate: todayInBogota(), weeks: 1 });
    expect((await otro.post(`/me/extras/${r.body.id}/cancel`, {})).status).toBe(404);
    expect((await otro.get('/admin/extras')).status).toBe(403);
    expect((await soporte.get('/admin/extras?status=PENDING_PAYMENT')).status).toBe(200);
    expect((await soporte.post(`/admin/extras/${r.body.id}/pay`, { method: 'EFECTIVO', reference: 'Caja 1' })).status).toBe(403);
    expect((await c.post(`/me/extras/${r.body.id}/cancel`, {})).body.status).toBe('CANCELLED');
  });
<<<<<<< HEAD

  it('vitrinas: solo semanas de temporada, con cupos, precio editable y pago con Wompi que se activa solo', async () => {
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    const anon = await new Client(ctx.app).init();
    const hoy = todayInBogota();
    const temporada = semanasDeTemporada('villeta', addDays(hoy, 7), addDays(hoy, 170));
    const semana = temporada[0]!.inicio;
    // Una semana que no es de temporada (o no es lunes) se rechaza.
    const fuera = Array.from({ length: 30 }, (_, i) => addDays(semana, 7 * (i + 1))).find((l) => !temporada.some((t) => t.inicio === l))!;

    // Precio y cupos los fija la administración (solo ADMIN).
    const cfg = (await admin.get('/admin/extras/config')).body;
    expect((await admin.put('/admin/extras/config', { precios: { ...cfg.precios, VITRINA_INICIO: 55_000 }, cupos: 1 })).status).toBe(200);

    const semanas = await anon.get('/extras/semanas?destination=villeta&type=VITRINA_INICIO');
    expect(semanas.status).toBe(200);
    expect(semanas.body.find((x: { inicio: string }) => x.inicio === semana)).toMatchObject({ libres: 1, cupos: 1, priceCop: 55_000 });

    const uno = await negocio();
    const dos = await negocio();
    expect((await uno.c.post('/me/extras', { type: 'VITRINA_INICIO', businessId: uno.b.id, weekStart: fuera })).status).toBe(400);
    const r = await uno.c.post('/me/extras', { type: 'VITRINA_INICIO', businessId: uno.b.id, weekStart: semana });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ type: 'VITRINA_INICIO', priceCop: 55_000, status: 'PENDING_PAYMENT' });
    // El cupo queda reservado: el segundo negocio no alcanza.
    expect((await dos.c.post('/me/extras', { type: 'VITRINA_INICIO', businessId: dos.b.id, weekStart: semana })).status).toBe(409);
    expect((await anon.get('/extras/semanas?destination=villeta&type=VITRINA_INICIO')).body.find((x: { inicio: string }) => x.inicio === semana).libres).toBe(0);
    // La del calendario tiene sus propios cupos.
    expect((await dos.c.post('/me/extras', { type: 'VITRINA_CALENDARIO', businessId: dos.b.id, weekStart: semana })).status).toBe(201);

    // Pago con Wompi: el webhook aprobado lo activa solo.
    expect((await dos.c.post(`/me/extras/${r.body.id}/checkout`, {})).status).toBe(404);
    const co = await uno.c.post(`/me/extras/${r.body.id}/checkout`, {});
    expect(co.status).toBe(200);
    expect(co.body.params['amount-in-cents']).toBe('5500000');
    const ev = wompiEvent({ id: `tx-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: 5_500_000 });
    expect((await sendWebhook(ctx.app, ev)).status).toBe(200);
    const mio = (await uno.c.get('/me/extras')).body.find((x: { id: string }) => x.id === r.body.id);
    expect(mio).toMatchObject({ status: 'PAID', paymentMethod: 'WOMPI' });
    // La semana es fija aunque se pague antes.
    expect(mio.startsAt).toBe(r.body.startsAt);
    expect((await uno.c.post(`/me/extras/${r.body.id}/checkout`, {})).status).toBe(409);

    // Un importe que no cuadra no activa nada.
    const co2 = await dos.c.post(`/me/extras/${(await dos.c.get('/me/extras')).body[0].id}/checkout`, {});
    await sendWebhook(ctx.app, wompiEvent({ id: `tx-${uniq()}`, reference: co2.body.reference, status: 'APPROVED', amount_in_cents: 100 }));
    expect((await dos.c.get('/me/extras')).body[0].status).toBe('PENDING_PAYMENT');

    const soporte = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    expect((await soporte.put('/admin/extras/config', cfg)).status).toBe(403);
    expect((await admin.put('/admin/extras/config', { precios: cfg.precios, cupos: 4 })).status).toBe(200);
  });
=======
>>>>>>> origin/main
});
