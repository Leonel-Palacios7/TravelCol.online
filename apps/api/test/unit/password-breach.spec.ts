import { createHash } from 'node:crypto';
import { PasswordBreachService } from '../../src/modules/auth/password-breach.service';
import { resetEnvCache } from '../../src/config/env';

describe('Contraseñas filtradas (k-anonimato)', () => {
  const svc = new PasswordBreachService();
  const realFetch = global.fetch;
  beforeAll(() => {
    process.env.DATABASE_URL ??= 'postgresql://x@localhost/x';
    process.env.PWNED_PASSWORDS_CHECK = 'true';
    resetEnvCache();
  });
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('solo envía los 5 primeros caracteres del SHA-1 y detecta la coincidencia', async () => {
    const sha1 = createHash('sha1').update('Villeta2026', 'utf8').digest('hex').toUpperCase();
    const calls: string[] = [];
    global.fetch = jest.fn(async (url: string | URL | Request) => {
      calls.push(String(url));
      return new Response(`0000000000000000000000000000000000A:3\r\n${sha1.slice(5)}:42\r\n`, { status: 200 });
    }) as typeof fetch;
    expect(await svc.breachCount('Villeta2026')).toBe(42);
    expect(calls).toEqual([`https://api.pwnedpasswords.com/range/${sha1.slice(0, 5)}`]);
    expect(calls[0]).not.toContain(sha1.slice(5));
    await expect(svc.assertNotBreached('Villeta2026')).rejects.toThrow(/filtraciones/);
  });

  it('permite la contraseña si el servicio no responde (falla abierta)', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('sin red');
    }) as typeof fetch;
    await expect(svc.assertNotBreached('Otra-Clave-2026')).resolves.toBeUndefined();
  });
});
