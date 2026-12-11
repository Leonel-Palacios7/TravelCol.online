import sharp from 'sharp';
import { baseCatalog, Client, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

/** Logo propio: solo el plan Premium lo muestra; se guarda en WebP ≤400 px sin metadatos. */
let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };
let premiumId: string;

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({ where: { slug: 'panaderias' }, create: { slug: 'panaderias', name: 'Panaderías', description: 'Prueba', icon: 'bread' }, update: {} });
  const gratis = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'gratis' },
    create: { slug: 'gratis', name: 'Gratis', description: 'Prueba', priceCop: 0, maxPhotos: 3, statsEnabled: false, linksEnabled: false },
    update: {},
  });
  const premium = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'premium' },
    create: { slug: 'premium', name: 'Premium', description: 'Prueba', priceCop: 79_900, maxPhotos: 40, statsEnabled: true, isFeatured: true, logoEnabled: true },
    update: { logoEnabled: true },
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: gratis.id };
  premiumId = premium.id;
});
afterAll(async () => ctx.close());

async function negocio(planId: string) {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `logo-${uniq()}`, name: `Panadería ${uniq()}`, categoryId: refs.categoryId, destinationId: refs.destinationId, planId,
      description: 'Pan francés, almojábanas y pandeyucas recién horneados cada mañana.', address: 'Calle 3 # 2-10', phone: '3105557777',
      status: 'ACTIVE', paidThrough: new Date(Date.now() + 30 * 86_400_000),
    },
  });
  return { b, c: await login(ctx.app, owner.email) };
}

describe('Logo propio (Premium)', () => {
  it('Premium sube, reemplaza y quita el logo; la ficha pública lo muestra', async () => {
    const { b, c } = await negocio(premiumId);
    const png = await sharp({ create: { width: 1200, height: 600, channels: 4, background: { r: 242, g: 140, b: 56, alpha: 0.5 } } })
      .png().withMetadata({ exif: { IFD0: { Copyright: 'secreto' } } }).toBuffer();

    const r1 = await c.agent.put(`/api/v1/me/businesses/${b.id}/logo`).set('X-CSRF-Token', c.csrf).attach('logo', png, { filename: 'logo.png', contentType: 'image/png' });
    expect(r1.status).toBe(200);
    expect(r1.body.logoUrl).toMatch(/^\/api\/v1\/media\/public\/businesses\/.+\/logo-.+\.webp$/);

    const img = await c.agent.get(r1.body.logoUrl).buffer(true).parse((res, cb) => { const d: Buffer[] = []; res.on('data', (x: Buffer) => d.push(x)); res.on('end', () => cb(null, Buffer.concat(d))); });
    const meta = await sharp(img.body as Buffer).metadata();
    // Se ajusta dentro de 400×400 sin recortar y conserva la transparencia.
    expect([meta.format, meta.width, meta.height, meta.hasAlpha, meta.exif]).toEqual(['webp', 400, 200, true, undefined]);

    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${b.slug}`)).body.logoUrl).toBe(r1.body.logoUrl);

    const r2 = await c.agent.put(`/api/v1/me/businesses/${b.id}/logo`).set('X-CSRF-Token', c.csrf).attach('logo', png, { filename: 'otro.png', contentType: 'image/png' });
    expect(r2.body.logoUrl).not.toBe(r1.body.logoUrl);
    expect((await c.agent.get(r1.body.logoUrl)).status).toBe(404);

    const falso = await c.agent.put(`/api/v1/me/businesses/${b.id}/logo`).set('X-CSRF-Token', c.csrf).attach('logo', Buffer.from('<svg onload=alert(1)>'.repeat(5)), { filename: 'x.png', contentType: 'image/png' });
    expect(falso.status).toBe(400);

    expect((await c.delete(`/me/businesses/${b.id}/logo`)).body.logoUrl).toBeNull();
    expect((await anon.get(`/businesses/${b.slug}`)).body.logoUrl).toBeNull();
  });

  it('el plan Gratis no puede subir logo y, si baja de Premium, el logo deja de mostrarse', async () => {
    const { b, c } = await negocio(refs.planId);
    const png = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#1f4a45' } }).png().toBuffer();
    const r = await c.agent.put(`/api/v1/me/businesses/${b.id}/logo`).set('X-CSRF-Token', c.csrf).attach('logo', png, { filename: 'logo.png', contentType: 'image/png' });
    expect(r.status).toBe(403);
    expect((await c.get(`/me/businesses/${b.id}/logo`)).body).toEqual({ logoUrl: null, enabled: false, planName: 'Gratis' });

    // Con Premium lo sube; al volver a Gratis se conserva, pero la ficha no lo muestra.
    await ctx.prisma.business.update({ where: { id: b.id }, data: { planId: premiumId } });
    expect((await c.agent.put(`/api/v1/me/businesses/${b.id}/logo`).set('X-CSRF-Token', c.csrf).attach('logo', png, { filename: 'logo.png', contentType: 'image/png' })).status).toBe(200);
    await ctx.prisma.business.update({ where: { id: b.id }, data: { planId: refs.planId } });
    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${b.slug}`)).body.logoUrl).toBeNull();
    expect((await c.get(`/me/businesses/${b.id}/logo`)).body.enabled).toBe(false);
  });

  it('otro usuario no puede cambiar el logo ajeno', async () => {
    const { b } = await negocio(premiumId);
    const otro = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await otro.get(`/me/businesses/${b.id}/logo`)).status).toBe(404);
    expect((await otro.delete(`/me/businesses/${b.id}/logo`)).status).toBe(404);
  });
});
