import { baseCatalog, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Eventos: cualquiera con cuenta propone, la administración aprueba y solo lo aprobado y vigente es público. */
let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
  await baseCatalog(ctx.prisma);
});
afterAll(() => ctx.close());

const enDias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const evento = (titulo: string, extra: Record<string, unknown> = {}) => ({
  title: titulo, description: 'Concierto al aire libre con bandas de la región y comida típica.', category: 'CONCIERTO', destination: 'villeta',
  venue: 'Parque principal', startsAt: enDias(5), endsAt: enDias(5.2), priceText: 'Entrada libre', organizerName: 'Casa de la Cultura',
  organizerWhatsapp: '300 123 4567', ...extra,
});

describe('Eventos', () => {
  it('queda en revisión, la administración lo publica y aparece en la lista pública', async () => {
    const autor = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const titulo = `Concierto ${uniq()}`;
    const r = await autor.post('/me/events', evento(titulo));
    expect(r.status).toBe(201);
    expect(r.body.status).toBe('PENDING');

    const anon = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await anon.get(`/events/${r.body.slug}`)).status).toBe(404);
    expect((await anon.get('/events?destination=villeta')).body.items.some((e: { title: string }) => e.title === titulo)).toBe(false);

    // Un turista no puede aprobar.
    expect((await autor.post(`/admin/events/${r.body.id}/publish`, {})).status).toBe(403);
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.post(`/admin/events/${r.body.id}/publish`, {})).status).toBe(200);

    const uno = await anon.get(`/events/${r.body.slug}`);
    expect(uno.status).toBe(200);
    expect(uno.body).toMatchObject({ title: titulo, organizerWhatsapp: '3001234567', destination: { slug: 'villeta' } });
    expect((await anon.get('/events?destination=villeta&category=CONCIERTO')).body.items.some((e: { title: string }) => e.title === titulo)).toBe(true);

    const mios = await autor.get('/me/events');
    expect(mios.body.find((e: { title: string }) => e.title === titulo).status).toBe('PUBLISHED');
  });

  it('valida fechas, municipio y teléfono, y permite rechazar con motivo', async () => {
    const autor = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await autor.post('/me/events', evento('Evento pasado', { startsAt: enDias(-3), endsAt: enDias(-2.9) }))).status).toBe(400);
    expect((await autor.post('/me/events', evento('Termina antes', { endsAt: enDias(4) }))).status).toBe(400);
    expect((await autor.post('/me/events', evento('Sin municipio', { destination: 'no-existe' }))).status).toBe(400);
    expect((await autor.post('/me/events', evento('Mal teléfono', { organizerWhatsapp: '123' }))).status).toBe(400);
    expect((await autor.post('/me/events', evento('Enlace http', { externalUrl: 'http://ejemplo.test' }))).status).toBe(400);

    const r = await autor.post('/me/events', evento(`Feria ${uniq()}`, { category: 'FERIA' }));
    const admin = await login(ctx.app, (await createUser(ctx.prisma, 'ADMIN')).email);
    expect((await admin.post(`/admin/events/${r.body.id}/reject`, { reason: 'x' })).status).toBe(400);
    expect((await admin.post(`/admin/events/${r.body.id}/reject`, { reason: 'Faltan datos del lugar' })).status).toBe(200);
    const mios = await autor.get('/me/events');
    expect(mios.body.find((e: { id: string }) => e.id === r.body.id)).toMatchObject({ status: 'REJECTED', rejectReason: 'Faltan datos del lugar' });
    const pend = await admin.get('/admin/events?status=REJECTED');
    expect(pend.body.items.some((e: { id: string }) => e.id === r.body.id)).toBe(true);
  });

  it('el autor puede cancelar su evento y otro usuario no', async () => {
    const autor = await login(ctx.app, (await createUser(ctx.prisma)).email);
    const r = await autor.post('/me/events', evento(`Caminata ${uniq()}`, { category: 'DEPORTE' }));
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await otro.post(`/me/events/${r.body.id}/cancel`, {})).status).toBe(404);
    expect((await autor.post(`/me/events/${r.body.id}/cancel`, {})).status).toBe(200);
    expect((await autor.post(`/me/events/${r.body.id}/cancel`, {})).status).toBe(409);
  });
});
