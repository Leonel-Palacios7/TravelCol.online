import { loadEnv } from '../../src/config/env';

describe('Configuración de producción', () => {
  const base = { NODE_ENV: 'production', DATABASE_URL: 'postgresql://x@localhost/x' } as NodeJS.ProcessEnv;
  const issues = (extra: NodeJS.ProcessEnv): string => {
    try {
      loadEnv({ ...base, ...extra });
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  };

  it('rechaza cookies sin Secure en producción', () => {
    expect(issues({ COOKIE_SECURE: 'false' })).toContain('COOKIE_SECURE');
  });

  it('acepta COOKIE_SECURE ausente (por defecto Secure en producción)', () => {
    expect(issues({})).not.toContain('COOKIE_SECURE');
  });
});
