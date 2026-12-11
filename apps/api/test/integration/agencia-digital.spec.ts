import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Agencia digital: el negocio pide un servicio, la administración cotiza, registra el pago y entrega. */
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

async function negocio() {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `agencia-${uniq()}`, name: `Panadería ${uniq()}`, ...refs,
      description: 'Pan francés, almojábanas y pandeyucas recién horneados cada mañana.', address: 'Calle 3 # 2-10', phone: '3105557777', status: 'ACTIVE',
    },
  });
  return { owner, b, c: await login(ctx.app, owner.email) };
}
const notas = 'Necesitamos fotos del local, la vitrina y los productos para la ficha y las redes.';

describe('Agencia digital', () => {
  it('el catálogo es público y viene de la migración', async () => {
    const anon = await new Client(ctx.app).init();
    const r = await anon.get('/agency/services');
    expect(r.status).toBe(200);
    expect(r.body.map((s: { slug: string }) => s.slug)).toEqual(['fotografia-profesional', 'redes-sociales', 'pagina-web', 'google-maps', 'logo-e-identidad']);
  });

  it('flujo completo: pedido → cotización → pago → entrega, con avisos', async () => {
    const { owner, b, c } = await negocio();
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);

    const r = await c.post('/me/agency/orders', { businessId: b.id, service: 'fotografia-profesional', notes: notas });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ status: 'REQUESTED', code: expect.stringMatching(/^AG-[0-9A-F]{6}$/), business: { id: b.id } });
    // No se duplica un pedido abierto del mismo servicio.
    expect((await c.post('/me/agency/orders', { businessId: b.id, service: 'fotografia-profesional', notes: notas })).status).toBe(409);

    // Pagar antes de cotizar no se puede.
    expect((await admin.post(`/admin/agency/orders/${r.body.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-1' })).status).toBe(409);
    expect((await admin.post(`/admin/agency/orders/${r.body.id}/quote`, { quoteCop: 5_000 })).status).toBe(400);
    const q = await admin.post(`/admin/agency/orders/${r.body.id}/quote`, { quoteCop: 350_000, quoteNotes: 'Incluye media jornada.' });
    expect(q.status).toBe(200);
    expect(q.body).toMatchObject({ status: 'QUOTED', quoteCop: 350_000 });
    const aviso = await ctx.prisma.notification.findFirst({ where: { userId: owner.id, type: 'AGENCY_ORDER_QUOTED' } });
    expect(aviso?.body).toContain('$350.000');

    expect((await admin.post(`/admin/agency/orders/${r.body.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-1' })).body.status).toBe('PAID');
    // Ya pagado, el negocio no lo puede cancelar.
    expect((await c.post(`/me/agency/orders/${r.body.id}/cancel`, {})).status).toBe(409);
    expect((await admin.post(`/admin/agency/orders/${r.body.id}/deliver`, { notes: 'Fotos en tu correo.' })).body.status).toBe('DELIVERED');

    const mios = await c.get('/me/agency/orders');
    expect(mios.body[0]).toMatchObject({ id: r.body.id, status: 'DELIVERED', service: { slug: 'fotografia-profesional' } });
    const lista = await admin.get('/admin/agency/orders?status=DELIVERED');
    expect(lista.body.items.some((o: { id: string }) => o.id === r.body.id)).toBe(true);
  });

  it('solo el dueño pide para su negocio, cancela lo suyo y no ve pedidos ajenos; un turista no administra', async () => {
    const { b, c } = await negocio();
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await otro.post('/me/agency/orders', { businessId: b.id, service: 'pagina-web', notes: notas })).status).toBe(404);
    expect((await c.post('/me/agency/orders', { businessId: b.id, service: 'no-existe', notes: notas })).status).toBe(400);
    expect((await c.post('/me/agency/orders', { businessId: b.id, service: 'pagina-web', notes: 'corto' })).status).toBe(400);

    const r = await c.post('/me/agency/orders', { businessId: b.id, service: 'pagina-web', notes: notas });
    expect((await otro.post(`/me/agency/orders/${r.body.id}/cancel`, {})).status).toBe(404);
    expect((await otro.get('/me/agency/orders')).body).toEqual([]);
    expect((await otro.get('/admin/agency/orders')).status).toBe(403);
    expect((await c.post(`/me/agency/orders/${r.body.id}/cancel`, {})).body.status).toBe('CANCELLED');
    // Cancelado, se puede volver a pedir.
    expect((await c.post('/me/agency/orders', { businessId: b.id, service: 'pagina-web', notes: notas })).status).toBe(201);
  });

  it('soporte cotiza pero solo la administración registra pagos', async () => {
    const { b, c } = await negocio();
    const soporte = await login(ctx.app, (await createUser(ctx.prisma, 'SUPPORT')).email);
    const r = await c.post('/me/agency/orders', { businessId: b.id, service: 'google-maps', notes: notas });
    expect((await soporte.post(`/admin/agency/orders/${r.body.id}/quote`, { quoteCop: 120_000 })).status).toBe(200);
    expect((await soporte.post(`/admin/agency/orders/${r.body.id}/pay`, { method: 'EFECTIVO', reference: 'Caja' })).status).toBe(403);
    expect((await soporte.post(`/admin/agency/orders/${r.body.id}/cancel`, { reason: 'El cliente desistió' })).body.status).toBe('CANCELLED');
  });
});
