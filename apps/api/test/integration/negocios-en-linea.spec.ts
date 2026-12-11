import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Negocios en línea: dominio propio único, verificación por registro TXT y filtro público. */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };
const ORIGINAL = process.env.DOMAIN_VERIFY_FAKE;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'artesanias-y-recuerdos' }, create: { slug: 'artesanias-y-recuerdos', name: 'Artesanías', description: 'Prueba', icon: 'gift' }, update: {} });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { categoryId: category.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => {
  process.env.DOMAIN_VERIFY_FAKE = ORIGINAL;
  await ctx.close();
});

const online = (name: string, website: string) => ({
  ...refs, name, isOnline: true, website, onlineCoverage: 'NACIONAL',
  description: 'Tienda virtual de artesanías de la región con envíos a todo el país.', phone: '310 555 1234', acceptTerms: true,
});

describe('Negocios en línea', () => {
  it('se registran sin dirección pero con dominio propio, que no se puede repetir', async () => {
    const owner = await createUser(ctx.prisma);
    const c = await login(ctx.app, owner.email);
    const dom = `tienda-${uniq()}.example`;
    // Sin web, o con una IP, no es un negocio en línea válido.
    expect((await c.post('/me/businesses', { ...online('Sin web', ''), website: undefined })).status).toBe(400);
    expect((await c.post('/me/businesses', online('Con IP', 'https://192.168.0.10'))).status).toBe(400);
    // Un negocio con local sigue exigiendo dirección.
    expect((await c.post('/me/businesses', { ...online('Local', `https://${dom}`), isOnline: false })).status).toBe(400);

    const r = await c.post('/me/businesses', online(`Artesanías ${uniq()}`, `https://www.${dom}/tienda`));
    expect(r.status).toBe(201);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(b).toMatchObject({ isOnline: true, domain: dom, onlineCoverage: 'NACIONAL', domainVerifiedAt: null });
    expect(b.domainToken).toBeTruthy();

    const other = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await other.post('/me/businesses', online(`Copia ${uniq()}`, `https://${dom}`))).status).toBe(409);
  });

  it('verifica el dominio con el registro TXT y pierde el sello si cambia de dominio', async () => {
    const owner = await createUser(ctx.prisma);
    const c = await login(ctx.app, owner.email);
    const dom = `cafe-${uniq()}.example`;
    const { body: { id } } = await c.post('/me/businesses', online(`Café ${uniq()}`, `https://${dom}`));

    const info = await c.get(`/me/businesses/${id}/domain`);
    expect(info.status).toBe(200);
    expect(info.body).toMatchObject({ domain: dom, verified: false, txtHost: `_travelcol.${dom}` });
    expect(info.body.txtValue).toMatch(/^travelcol-verificacion=/);
    // Otro usuario no ve las instrucciones.
    const intruso = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await intruso.get(`/me/businesses/${id}/domain`)).status).toBe(404);

    process.env.DOMAIN_VERIFY_FAKE = 'missing';
    const fallo = await c.post(`/me/businesses/${id}/domain/verify`);
    expect(fallo.status).toBe(400);
    expect(fallo.body.message).toContain('registro TXT');

    process.env.DOMAIN_VERIFY_FAKE = 'found';
    const ok = await c.post(`/me/businesses/${id}/domain/verify`);
    expect(ok.status).toBe(200);
    expect(ok.body.verified).toBe(true);

    // Cambiar el dominio exige verificarlo de nuevo.
    expect((await c.patch(`/me/businesses/${id}`, { website: `https://nuevo-${dom}` })).status).toBe(200);
    const after = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(after.domain).toBe(`nuevo-${dom}`);
    expect(after.domainVerifiedAt).toBeNull();
  });

  it('el directorio filtra los negocios en línea y muestra si el dominio está verificado', async () => {
    const owner = await createUser(ctx.prisma);
    const dom = `pub-${uniq()}.example`;
    const b = await ctx.prisma.business.create({
      data: {
        ...refs, ownerId: owner.id, slug: `en-linea-${uniq()}`, name: `En línea ${uniq()}`, description: 'Prueba de negocio en línea publicado.',
        address: 'Atención en línea', phone: '+573105551234', website: `https://${dom}`, isOnline: true, domain: dom, domainToken: 't',
        domainVerifiedAt: new Date(), onlineCoverage: 'NACIONAL', status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000),
      },
    });
    const anon = await new Client(ctx.app).init();
    const r = await anon.get('/businesses?enLinea=1&pageSize=48');
    expect(r.status).toBe(200);
    expect(r.body.items.every((x: { isOnline: boolean }) => x.isOnline)).toBe(true);
    const mine = r.body.items.find((x: { id: string }) => x.id === b.id);
    expect(mine).toMatchObject({ domain: dom, domainVerified: true, onlineCoverage: 'NACIONAL' });
    expect(mine.domainToken).toBeUndefined();
    const locales = await anon.get('/businesses?enLinea=0&pageSize=48');
    expect(locales.body.items.some((x: { id: string }) => x.id === b.id)).toBe(false);
  });
});

describe('Premium: local físico y tienda en línea en la misma ficha', () => {
  it('solo el plan Premium acepta las dos opciones y la ficha muestra ambas', async () => {
    // Planes propios de esta prueba (slug único) para no alterar los que usan otras pruebas.
    const premium = await ctx.prisma.subscriptionPlan.create({ data: { slug: `premium-${uniq()}`, name: 'Premium', description: 'Prueba', priceCop: 79_900, hybridEnabled: true } });
    const owner = await createUser(ctx.prisma);
    const c = await login(ctx.app, owner.email);
    const dom = `hibrido-${uniq()}.example`;
    const datos = { ...online(`Híbrido ${uniq()}`, `https://${dom}`), isHybrid: true, address: 'Calle 5 # 4-20' };
    // Con un plan que no lo incluye, se rechaza.
    const sinPlan = await c.post('/me/businesses', datos);
    expect(sinPlan.status).toBe(400);
    expect(sinPlan.body.message).toContain('Premium');
    // Sin dirección tampoco: es un local físico.
    expect((await c.post('/me/businesses', { ...datos, planId: premium.id, address: undefined })).status).toBe(400);

    const r = await c.post('/me/businesses', { ...datos, planId: premium.id, location: { lat: 5.01, lng: -74.47 } });
    expect(r.status).toBe(201);
    const b = await ctx.prisma.business.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(b).toMatchObject({ isOnline: true, isHybrid: true, domain: dom, address: 'Calle 5 # 4-20' });
    expect(b.latitude).not.toBeNull();

    await ctx.prisma.business.update({ where: { id: b.id }, data: { status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000) } });
    const anon = await new Client(ctx.app).init();
    const ficha = await anon.get(`/businesses/${b.slug}`);
    expect(ficha.status).toBe(200);
    expect(ficha.body).toMatchObject({ isOnline: true, isHybrid: true, address: 'Calle 5 # 4-20' });
    expect(ficha.body.plan.hybridEnabled).toBeUndefined();
    // Aparece tanto en negocios en línea como en el directorio de locales.
    const enLinea = await anon.get('/businesses?enLinea=1&pageSize=48');
    expect(enLinea.body.items.some((x: { id: string }) => x.id === b.id)).toBe(true);
    const locales = await anon.get('/businesses?enLinea=0&pageSize=48');
    expect(locales.body.items.some((x: { id: string }) => x.id === b.id)).toBe(true);

    // Si el negocio deja Premium, la ficha deja de mostrarse como híbrida.
    const destacado = await ctx.prisma.subscriptionPlan.create({ data: { slug: `destacado-${uniq()}`, name: 'Destacado', description: 'Prueba', priceCop: 29_900 } });
    await ctx.prisma.business.update({ where: { id: b.id }, data: { planId: destacado.id } });
    expect((await anon.get(`/businesses/${b.slug}`)).body.isHybrid).toBe(false);
    // Y no puede volver a pedir las dos opciones sin Premium.
    expect((await c.patch(`/me/businesses/${b.id}`, { isHybrid: true })).status).toBe(400);
  });
});
