import sharp from 'sharp';
import request from 'supertest';
import { resetEnvCache } from '../../src/config/env';
import { createTestApp, createUser, login, TestCtx } from './helpers';
import { NotificationsService } from '../../src/modules/notifications/notifications.service';

let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

describe('Foto de perfil', () => {
  it('sube, reemplaza y quita la foto; queda cuadrada, en WebP y sin EXIF', async () => {
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const foto = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#f28c38' } })
      .jpeg().withMetadata({ exif: { IFD0: { Copyright: 'GPS secreto' } } }).toBuffer();

    const r1 = await c.agent.put('/api/v1/users/me/avatar').set('X-CSRF-Token', c.csrf).attach('photo', foto, { filename: 'yo.jpg', contentType: 'image/jpeg' });
    expect(r1.status).toBe(200);
    expect(r1.body.avatarUrl).toMatch(/^\/api\/v1\/media\/public\/avatars\/.+\.webp$/);
    const me = await c.agent.get('/api/v1/users/me');
    expect(me.body.avatarUrl).toBe(r1.body.avatarUrl);

    const img = await c.agent.get(r1.body.avatarUrl).buffer(true).parse((res, cb) => { const d: Buffer[] = []; res.on('data', (x: Buffer) => d.push(x)); res.on('end', () => cb(null, Buffer.concat(d))); });
    expect(img.status).toBe(200);
    const meta = await sharp(img.body as Buffer).metadata();
    expect([meta.format, meta.width, meta.height, meta.exif]).toEqual(['webp', 400, 400, undefined]);

    const primera = (await ctx.prisma.user.findUniqueOrThrow({ where: { id: u.id } })).avatarKey;
    const r2 = await c.agent.put('/api/v1/users/me/avatar').set('X-CSRF-Token', c.csrf).attach('photo', foto, { filename: 'otra.jpg', contentType: 'image/jpeg' });
    expect(r2.body.avatarUrl).not.toBe(r1.body.avatarUrl);
    expect((await c.agent.get(`/api/v1/media/${primera}`)).status).toBe(404);

    const falso = await c.agent.put('/api/v1/users/me/avatar').set('X-CSRF-Token', c.csrf).attach('photo', Buffer.from('<script>alert(1)</script>'.repeat(5)), { filename: 'x.png', contentType: 'image/png' });
    expect(falso.status).toBe(400);

    const del = await c.delete('/users/me/avatar');
    expect(del.body.avatarUrl).toBeNull();
    expect((await c.agent.get('/api/v1/users/me')).body.avatarUrl).toBeNull();
  });

  it('sin sesión no se puede subir', async () => {
    const r = await request(ctx.app.getHttpServer()).put('/api/v1/users/me/avatar');
    expect([401, 403]).toContain(r.status);
  });
});

describe('Correos desviados en desarrollo (MAIL_REDIRECT_TO)', () => {
  it('manda el correo al buzón de pruebas con el destinatario original en el asunto', async () => {
    const prev = process.env.MAIL_REDIRECT_TO;
    process.env.MAIL_REDIRECT_TO = 'pruebas@travelcol.test';
    process.env.MAIL_DRIVER = 'log';
    resetEnvCache();
    const svc = ctx.app.get(NotificationsService);
    const spy = jest.spyOn((svc as unknown as { logger: { log: (m: string) => void } }).logger, 'log');
    // Otras pruebas dejan correos pendientes: se despejan para que el lote de 50 incluya el de esta prueba.
    await ctx.prisma.emailOutbox.deleteMany({ where: { status: 'PENDING' } });
    await ctx.prisma.emailOutbox.create({ data: { toEmail: 'cliente@ejemplo.test', template: 'generic', subject: 'Hola', payload: { body: 'x' } } });
    await svc.dispatchPending(50);
    expect(spy.mock.calls.map((x) => String(x[0])).join('\n')).toContain('"[Para: cliente@ejemplo.test] Hola" para pruebas@travelcol.test');
    process.env.MAIL_REDIRECT_TO = prev ?? '';
    process.env.MAIL_DRIVER = 'disabled';
    resetEnvCache();
  });
});
