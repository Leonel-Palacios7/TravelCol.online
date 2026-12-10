import sharp from 'sharp';
import { createTestApp, createUser, login, TestCtx } from './helpers';

let ctx: TestCtx;
let PNG: Buffer;
beforeAll(async () => {
  ctx = await createTestApp();
  PNG = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#2a645e' } }).png().toBuffer();
});
afterAll(async () => ctx.close());

describe('Foto de perfil', () => {
  it('se sube, aparece en la sesión, se sirve como imagen, se reemplaza y se quita; rechaza lo que no es imagen', async () => {
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const subir = (buf: Buffer, name = 'yo.png') => c.agent.put('/api/v1/users/me/avatar').set('X-CSRF-Token', c.csrf).attach('photo', buf, { filename: name, contentType: 'image/png' });

    const r1 = await subir(PNG);
    expect(r1.status).toBe(200);
    expect(r1.body.avatarUrl).toMatch(/^\/api\/v1\/media\/public\/avatars\//);
    expect((await c.get('/users/me')).body.avatarUrl).toBe(r1.body.avatarUrl);
    const img = await c.agent.get(r1.body.avatarUrl);
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');

    // Reemplazar borra la anterior.
    const r2 = await subir(PNG, 'otra.png');
    expect(r2.body.avatarUrl).not.toBe(r1.body.avatarUrl);
    expect((await c.agent.get(r1.body.avatarUrl)).status).toBe(404);

    // Un archivo que no es imagen se rechaza.
    expect((await subir(Buffer.from('<script>alert(1)</script>'.repeat(10)), 'x.png')).status).toBe(400);

    expect((await c.delete('/users/me/avatar')).status).toBe(200);
    expect((await c.get('/users/me')).body.avatarUrl).toBeNull();

    // Sin sesión no se puede.
    const { Client } = await import('./helpers');
    const anon = await new Client(ctx.app).init();
    expect((await anon.agent.put('/api/v1/users/me/avatar').set('X-CSRF-Token', anon.csrf).attach('photo', PNG, 'a.png')).status).toBe(401);
  });
});
