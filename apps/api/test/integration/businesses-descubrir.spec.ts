import sharp from 'sharp';
import { BusinessesService } from '../../src/modules/businesses/businesses.service';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string; destinationSlug: string; categorySlug: string };
let PNG: Buffer;

const TODO_EL_DIA = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: '00:00', close: '23:59' }));
/** Solo los lunes de 8:00 a 12:00 (hora de Colombia). */
const LUNES_MANANA = [{ day: 1, open: '08:00', close: '12:00' }];

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const cat = await ctx.prisma.businessCategory.create({ data: { slug: `cat-${uniq()}`, name: 'Panaderías prueba', description: 'Prueba', icon: 'croissant' } });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { categoryId: cat.id, destinationId: destination.id, planId: plan.id, destinationSlug: destination.slug, categorySlug: cat.slug };
  PNG = await sharp({ create: { width: 32, height: 24, channels: 3, background: '#f28c38' } }).png().toBuffer();
});
afterAll(async () => ctx.close());

/** Negocio ya publicado (ACTIVE), creado directo en la base para aislar estas pruebas del cobro. */
async function activeBusiness(extra: { weeklyHours?: object; whatsapp?: string | null; latitude?: number; longitude?: number; status?: 'ACTIVE' | 'SUSPENDED' } = {}) {
  const owner = await createUser(ctx.prisma);
  const name = `Panadería ${uniq()}`;
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `p-${uniq()}`, name, categoryId: refs.categoryId, destinationId: refs.destinationId, planId: refs.planId,
      description: 'Pan recién horneado todos los días para vecinos y viajeros.', address: 'Calle 1', phone: '+573105551234',
      whatsapp: extra.whatsapp === undefined ? '+573105551234' : extra.whatsapp, status: extra.status ?? 'ACTIVE',
      weeklyHours: extra.weeklyHours, latitude: extra.latitude, longitude: extra.longitude,
      paidThrough: new Date(Date.now() + 20 * 86_400_000),
      suspendedAt: extra.status === 'SUSPENDED' ? new Date() : null,
    },
  });
  return { b, owner };
}

describe('Descubrir y comparar: horario, filtros, mapa, favoritos y reseñas', () => {
  it('filtra por "abierto ahora" según la hora de Colombia y pagina sobre los abiertos', async () => {
    const abierto = await activeBusiness({ weeklyHours: TODO_EL_DIA });
    const lunes = await activeBusiness({ weeklyHours: LUNES_MANANA });
    const sinHorario = await activeBusiness();
    const svc = ctx.app.get(BusinessesService);
    const q = { category: refs.categorySlug, abierto: '1' as const, orden: 'nombre' as const, page: 1, pageSize: 48 };

    // Lunes 7-dic-2026 a las 9:00 a. m. en Colombia = 14:00 UTC.
    const lunes9 = await svc.search(q, new Date('2026-12-07T14:00:00Z'));
    const ids9 = lunes9.items.map((i) => i.id);
    expect(ids9).toEqual(expect.arrayContaining([abierto.b.id, lunes.b.id]));
    expect(ids9).not.toContain(sinHorario.b.id);

    // Lunes a la 1:00 p. m.: la panadería de la mañana ya cerró.
    const ids13 = (await svc.search(q, new Date('2026-12-07T18:00:00Z'))).items.map((i) => i.id);
    expect(ids13).toContain(abierto.b.id);
    expect(ids13).not.toContain(lunes.b.id);

    // Por HTTP: la de 24 horas siempre aparece; la respuesta trae el horario validado.
    const anon = await new Client(ctx.app).init();
    const res = await anon.get(`/businesses?category=${refs.categorySlug}&abierto=1`);
    expect(res.status).toBe(200);
    const item = res.body.items.find((i: { id: string }) => i.id === abierto.b.id);
    expect(item.weeklyHours).toHaveLength(7);
    expect(item.rating).toEqual({ avg: 0, count: 0 });
  });

  it('filtra por WhatsApp y rechaza parámetros desconocidos', async () => {
    const con = await activeBusiness();
    const sin = await activeBusiness({ whatsapp: null });
    const anon = await new Client(ctx.app).init();
    const ids = (await anon.get(`/businesses?category=${refs.categorySlug}&whatsapp=1&pageSize=48`)).body.items.map((i: { id: string }) => i.id);
    expect(ids).toContain(con.b.id);
    expect(ids).not.toContain(sin.b.id);
    expect((await anon.get('/businesses?orden=precio')).status).toBe(400);
    expect((await anon.get('/businesses?hackeo=1')).status).toBe(400);
  });

  it('el dueño guarda horario y ubicación válidos; se rechazan franjas inválidas y coordenadas fuera de Colombia', async () => {
    const { b, owner } = await activeBusiness();
    const c = await login(ctx.app, owner.email);
    expect((await c.patch(`/me/businesses/${b.id}`, { weeklyHours: [{ day: 1, open: '08:00', close: '08:00' }] })).status).toBe(400);
    expect((await c.patch(`/me/businesses/${b.id}`, { weeklyHours: [{ day: 9, open: '08:00', close: '12:00' }] })).status).toBe(400);
    expect((await c.patch(`/me/businesses/${b.id}`, { location: { lat: 40.4, lng: -3.7 } })).status).toBe(400);
    const ok = await c.patch(`/me/businesses/${b.id}`, { weeklyHours: LUNES_MANANA, location: { lat: 5.0136, lng: -74.4718 } });
    expect(ok.status).toBe(200);
    const anon = await new Client(ctx.app).init();
    const pub = await anon.get(`/businesses/${b.slug}`);
    expect(pub.body.weeklyHours).toEqual(LUNES_MANANA);
    expect(pub.body.location).toEqual({ lat: 5.0136, lng: -74.4718 });
    // null borra horario y ubicación.
    expect((await c.patch(`/me/businesses/${b.id}`, { weeklyHours: null, location: null })).status).toBe(200);
    const after = await anon.get(`/businesses/${b.slug}`);
    expect(after.body.weeklyHours).toBeNull();
    expect(after.body.location).toBeNull();
  });

  it('el mapa solo muestra negocios publicados con ubicación', async () => {
    const con = await activeBusiness({ latitude: 5.01, longitude: -74.47 });
    const sin = await activeBusiness();
    const suspendido = await activeBusiness({ latitude: 5.02, longitude: -74.46, status: 'SUSPENDED' });
    const anon = await new Client(ctx.app).init();
    const res = await anon.get(`/businesses/map?destination=${refs.destinationSlug}&category=${refs.categorySlug}`);
    expect(res.status).toBe(200);
    const slugs = res.body.map((p: { slug: string }) => p.slug);
    expect(slugs).toContain(con.b.slug);
    expect(slugs).not.toContain(sin.b.slug);
    expect(slugs).not.toContain(suspendido.b.slug);
    const pin = res.body.find((p: { slug: string }) => p.slug === con.b.slug);
    expect(pin).toMatchObject({ lat: 5.01, lng: -74.47 });
    expect(pin).not.toHaveProperty('ownerId');
  });

  it('favoritos: estado anónimo sin 401, guardar, listar, quitar; no se guardan negocios inactivos', async () => {
    const { b } = await activeBusiness();
    const inactivo = await activeBusiness({ status: 'SUSPENDED' });
    const anon = await new Client(ctx.app).init();
    const st = await anon.get('/business-favorites/state');
    expect(st.status).toBe(200);
    expect(st.body).toEqual({ authenticated: false, ids: [] });
    expect((await anon.put(`/me/business-favorites/${b.id}`)).status).toBe(401);

    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    expect((await c.put(`/me/business-favorites/${b.id}`)).status).toBe(200);
    expect((await c.put(`/me/business-favorites/${b.id}`)).status).toBe(200); // idempotente
    expect((await c.put(`/me/business-favorites/${inactivo.b.id}`)).status).toBe(404);
    expect((await c.get('/business-favorites/state')).body).toEqual({ authenticated: true, ids: [b.id] });
    const list = await c.get('/me/business-favorites');
    expect(list.body.map((x: { id: string }) => x.id)).toEqual([b.id]);
    expect((await c.delete(`/me/business-favorites/${b.id}`)).status).toBe(200);
    expect((await c.get('/me/business-favorites')).body).toEqual([]);
  });

  it('reseñas con fotos: reglas, promedio, distribución y moderación', async () => {
    const { b, owner } = await activeBusiness();
    const comment = 'Pan muy fresco y atención amable, volveremos el próximo puente.';

    // El dueño no puede reseñar su propio negocio; tampoco alguien sin correo verificado.
    const ownerC = await login(ctx.app, owner.email);
    expect((await ownerC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', ownerC.csrf).field('rating', '5').field('comment', comment)).status).toBe(403);
    const noVer = await createUser(ctx.prisma, 'TOURIST', { verified: false });
    const noVerC = await login(ctx.app, noVer.email);
    expect((await noVerC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', noVerC.csrf).field('rating', '5').field('comment', comment)).status).toBe(403);

    // Un visitante con dos fotos.
    const a = await createUser(ctx.prisma);
    const aC = await login(ctx.app, a.email);
    const r1 = await aC.agent
      .post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', aC.csrf)
      .field('rating', '5').field('comment', comment)
      .attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' })
      .attach('photos', PNG, { filename: 'b.png', contentType: 'image/png' });
    expect(r1.status).toBe(201);
    expect(r1.body.status).toBe('PUBLISHED');
    // Una sola reseña por persona y negocio.
    expect((await aC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', aC.csrf).field('rating', '1').field('comment', comment)).status).toBe(409);

    // Archivo falso: se rechaza y no queda reseña.
    const f = await createUser(ctx.prisma);
    const fC = await login(ctx.app, f.email);
    const falso = await fC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', fC.csrf)
      .field('rating', '4').field('comment', comment)
      .attach('photos', Buffer.from('<script>alert(1)</script>'.repeat(5)), { filename: 'x.png', contentType: 'image/png' });
    expect(falso.status).toBe(400);
    // Calificación fuera de rango.
    expect((await fC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', fC.csrf).field('rating', '6').field('comment', comment)).status).toBe(400);

    // Otra reseña de 3 estrellas → promedio 4.0.
    const r2 = await fC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', fC.csrf).field('rating', '3').field('comment', comment);
    expect(r2.status).toBe(201);
    // Con enlaces: queda oculta y no cuenta.
    const s = await createUser(ctx.prisma);
    const sC = await login(ctx.app, s.email);
    const spam = await sC.agent.post(`/api/v1/businesses/${b.id}/reviews`).set('X-CSRF-Token', sC.csrf).field('rating', '1').field('comment', 'Compra barato en https://spam.example ya mismo');
    expect(spam.body.status).toBe('HIDDEN');

    const anon = await new Client(ctx.app).init();
    const pub = await anon.get(`/businesses/${b.slug}`);
    expect(pub.body.rating).toEqual({ avg: 4, count: 2 });
    const list = await anon.get(`/businesses/${b.slug}/reviews`);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(2);
    expect(list.body.distribution).toMatchObject({ 5: 1, 3: 1, 1: 0 });
    const conFotos = list.body.items.find((r: { rating: number }) => r.rating === 5);
    expect(conFotos.photos).toHaveLength(2);
    // Nombre público abreviado; sin correo ni id del autor.
    expect(conFotos.author).toBe('Usuario T.');
    expect(conFotos).not.toHaveProperty('userId');
    // La foto se sirve desde la zona pública.
    const foto = await anon.agent.get(conFotos.photos[0].url);
    expect(foto.status).toBe(200);
    expect(foto.headers['content-type']).toBe('image/png');

    // Moderación: ocultar la de 5 estrellas recalcula el promedio. Un turista no puede moderar.
    expect((await aC.patch(`/admin/business-reviews/${r1.body.id}`, { status: 'HIDDEN', reason: 'Prueba de permisos' })).status).toBe(403);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const adminC = await login(ctx.app, admin.email);
    expect((await adminC.patch(`/admin/business-reviews/${r1.body.id}`, { status: 'HIDDEN', reason: 'Fotos no corresponden' })).status).toBe(200);
    expect((await anon.get(`/businesses/${b.slug}`)).body.rating).toEqual({ avg: 3, count: 1 });
    const hidden = await adminC.get('/admin/business-reviews?status=HIDDEN&pageSize=100');
    expect(hidden.body.items.map((r: { id: string }) => r.id)).toEqual(expect.arrayContaining([r1.body.id, spam.body.id]));

    // Orden por calificación: este negocio (3.0) va antes que uno sin reseñas.
    const otro = await activeBusiness();
    const ord = await anon.get(`/businesses?category=${refs.categorySlug}&orden=calificacion&pageSize=48`);
    const ids = ord.body.items.map((i: { id: string }) => i.id);
    expect(ids.indexOf(b.id)).toBeLessThan(ids.indexOf(otro.b.id));
    expect((await anon.get(`/businesses?category=${refs.categorySlug}&calificacion=3&pageSize=48`)).body.items.map((i: { id: string }) => i.id)).toEqual([b.id]);
  });
});
