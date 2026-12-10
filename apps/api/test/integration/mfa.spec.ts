import { Secret, TOTP } from 'otpauth';
import { resetEnvCache } from '../../src/config/env';
import { Client, createTestApp, createUser, login, PASSWORD, TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

/** Código TOTP del intervalo indicado (0 = actual, 1 = siguiente). */
const code = (secret: string, offset = 0) =>
  new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30 }).generate({ timestamp: Date.now() + offset * 30_000 });

async function enrolar(c: Client) {
  const setup = await c.post('/auth/mfa/setup');
  expect(setup.status).toBe(200);
  expect(setup.body.otpauthUri).toMatch(/^otpauth:\/\/totp\/TravelCol\.online:/);
  expect(setup.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
  const enable = await c.post('/auth/mfa/enable', { code: code(setup.body.secret) });
  expect(enable.status).toBe(200);
  expect(enable.body.recoveryCodes).toHaveLength(10);
  return { secret: setup.body.secret as string, recovery: enable.body.recoveryCodes as string[] };
}

describe('Segundo factor (TOTP)', () => {
  it('activa el segundo factor: el secreto queda cifrado y el ingreso pide el código', async () => {
    const user = await createUser(ctx.prisma, 'TOURIST');
    const c = await login(ctx.app, user.email);
    const { secret } = await enrolar(c);

    const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.mfaSecretEnc).toMatch(/^v1\./);
    expect(stored.mfaSecretEnc).not.toContain(secret);
    expect((await c.get('/users/me')).body.mfaEnabled).toBe(true);

    // Con contraseña correcta NO hay sesión todavía.
    const nuevo = await new Client(ctx.app).init();
    const paso1 = await nuevo.post('/auth/login', { email: user.email, password: PASSWORD });
    expect(paso1.body).toEqual({ mfaRequired: true });
    expect((await nuevo.get('/users/me')).status).toBe(401);

    // Un código ya usado (el de la activación) no sirve: se usa el del siguiente intervalo.
    const repetido = await nuevo.post('/auth/mfa/verify', { code: code(secret) });
    expect(repetido.status).toBe(401);
    const paso2 = await nuevo.post('/auth/mfa/verify', { code: code(secret, 1) });
    expect(paso2.status).toBe(200);
    expect(paso2.body.email).toBe(user.email);
    expect((await nuevo.get('/users/me')).status).toBe(200);
  });

  it('acepta un código de recuperación una sola vez', async () => {
    const user = await createUser(ctx.prisma, 'TOURIST');
    const { recovery } = await enrolar(await login(ctx.app, user.email));
    const a = await new Client(ctx.app).init();
    await a.post('/auth/login', { email: user.email, password: PASSWORD });
    expect((await a.post('/auth/mfa/verify', { code: recovery[0]!.toLowerCase() })).status).toBe(200);
    const b = await new Client(ctx.app).init();
    await b.post('/auth/login', { email: user.email, password: PASSWORD });
    expect((await b.post('/auth/mfa/verify', { code: recovery[0] })).status).toBe(401);
  });

  it('sin el desafío de la contraseña, un código válido no abre sesión', async () => {
    const user = await createUser(ctx.prisma, 'TOURIST');
    const { secret } = await enrolar(await login(ctx.app, user.email));
    const c = await new Client(ctx.app).init();
    expect((await c.post('/auth/mfa/verify', { code: code(secret, 1) })).status).toBe(401);
  });

  it('bloquea la cuenta tras 5 códigos incorrectos', async () => {
    const user = await createUser(ctx.prisma, 'TOURIST');
    const { secret } = await enrolar(await login(ctx.app, user.email));
    const c = await new Client(ctx.app).init();
    await c.post('/auth/login', { email: user.email, password: PASSWORD });
    for (let i = 0; i < 5; i++) expect((await c.post('/auth/mfa/verify', { code: '000000' })).status).toBe(401);
    // Incluso el código correcto se rechaza mientras dure el bloqueo.
    expect((await c.post('/auth/mfa/verify', { code: code(secret, 1) })).status).toBe(401);
    const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.lockedUntil!.getTime()).toBeGreaterThan(Date.now());
  });

  it('exige segundo factor al personal antes de usar el panel y no permite quitarlo', async () => {
    process.env.MFA_REQUIRED_FOR_STAFF = 'true';
    resetEnvCache();
    try {
      const admin = await createUser(ctx.prisma, 'ADMIN');
      const c = await login(ctx.app, admin.email);
      expect((await c.get('/users/me')).body.mfaEnrollmentRequired).toBe(true);
      const bloqueado = await c.get('/admin/dashboard');
      expect(bloqueado.status).toBe(403);
      expect(bloqueado.body.code).toBe('MFA_ENROLLMENT_REQUIRED');

      const { secret } = await enrolar(c);
      expect((await c.get('/admin/dashboard')).status).toBe(200);
      const quitar = await c.post('/auth/mfa/disable', { password: PASSWORD, code: code(secret, 1) });
      expect(quitar.status).toBe(403);
    } finally {
      process.env.MFA_REQUIRED_FOR_STAFF = 'false';
      resetEnvCache();
    }
  });

  it('un turista puede desactivarlo con contraseña y código', async () => {
    const user = await createUser(ctx.prisma, 'TOURIST');
    const c = await login(ctx.app, user.email);
    const { secret } = await enrolar(c);
    expect((await c.post('/auth/mfa/disable', { password: `${PASSWORD}-incorrecta`, code: code(secret, 1) })).status).toBe(401);
    expect((await c.post('/auth/mfa/disable', { password: PASSWORD, code: code(secret, 1) })).status).toBe(200);
    const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.mfaSecretEnc).toBeNull();
    expect(await ctx.prisma.mfaRecoveryCode.count({ where: { userId: user.id } })).toBe(0);
  });
});
