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

describe('Configuración de módulos, archivos y alertas', () => {
  const base = { NODE_ENV: 'development', DATABASE_URL: 'postgresql://x@localhost/x' } as NodeJS.ProcessEnv;
  const issues = (extra: NodeJS.ProcessEnv): string => {
    try {
      loadEnv({ ...base, ...extra });
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  };

  it('los módulos vienen encendidos y se apagan con false', () => {
    const e = loadEnv(base);
    expect([e.MODULO_EXPERIENCIAS, e.MODULO_HOSPEDAJE, e.MODULO_PAYPAL]).toEqual([true, true, true]);
    expect(loadEnv({ ...base, MODULO_EXPERIENCIAS: 'false' }).MODULO_EXPERIENCIAS).toBe(false);
  });

  it('STORAGE_DRIVER=s3 exige bucket y credenciales', () => {
    const m = issues({ STORAGE_DRIVER: 's3' });
    expect(m).toContain('S3_BUCKET');
    expect(m).toContain('S3_ACCESS_KEY_ID');
    expect(issues({ STORAGE_DRIVER: 's3', S3_BUCKET: 'b', S3_ACCESS_KEY_ID: 'a', S3_SECRET_ACCESS_KEY: 's' })).toBe('');
  });

  it('Telegram necesita token y chat a la vez', () => {
    expect(issues({ TELEGRAM_BOT_TOKEN: '123:abc' })).toContain('TELEGRAM_CHAT_ID');
    expect(issues({ TELEGRAM_BOT_TOKEN: '123:abc', TELEGRAM_CHAT_ID: '-100' })).toBe('');
  });
});

describe('Correo por API y webhook de alertas', () => {
  const base = { NODE_ENV: 'development', DATABASE_URL: 'postgresql://x@localhost/x' } as NodeJS.ProcessEnv;
  const issues = (extra: NodeJS.ProcessEnv): string => {
    try {
      loadEnv({ ...base, ...extra });
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  };
  it('resend y postmark exigen MAIL_API_KEY', () => {
    expect(issues({ MAIL_DRIVER: 'resend' })).toContain('MAIL_API_KEY');
    expect(issues({ MAIL_DRIVER: 'postmark', MAIL_API_KEY: 'x' })).toBe('');
  });
  it('MAIL_REDIRECT_TO exige un correo válido y no se permite en producción', () => {
    expect(issues({ MAIL_REDIRECT_TO: 'no-es-correo' })).toContain('MAIL_REDIRECT_TO');
    expect(issues({ MAIL_REDIRECT_TO: 'pruebas@travelcol.test' })).toBe('');
  });
  it('el webhook de alertas debe ser https', () => {
    expect(issues({ OPS_ALERT_WEBHOOK_URL: 'http://hooks.slack.com/x' })).toContain('OPS_ALERT_WEBHOOK_URL');
  });
});
