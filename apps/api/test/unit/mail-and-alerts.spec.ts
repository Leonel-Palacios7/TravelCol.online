import { loadEnv } from '../../src/config/env';
import { renderTransactionalEmail } from '../../src/modules/notifications/mail-template';
import { MailSendError, sendMail } from '../../src/modules/notifications/mail-transport';
import { alertLines } from '../../src/modules/jobs/ops-alerts.service';

const mail = { to: 'turista@example.com', subject: 'Hola', html: '<p>Hola</p>', text: 'Hola' };

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('Envío de correo por API', () => {
  it('Resend: usa la llave como Bearer y devuelve el id', async () => {
    const f = fakeFetch(200, { id: 'abc' });
    const id = await sendMail({ driver: 'resend', apiKey: 're_x', from: 'TC <a@b.co>', replyTo: 'ayuda@b.co' }, mail, f.impl);
    expect(id).toBe('abc');
    expect(f.calls[0]!.url).toBe('https://api.resend.com/emails');
    const headers = f.calls[0]!.init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer re_x');
    expect(JSON.parse(String(f.calls[0]!.init.body))).toMatchObject({ to: ['turista@example.com'], reply_to: 'ayuda@b.co' });
  });

  it('Postmark: usa su cabecera de token', async () => {
    const f = fakeFetch(200, { MessageID: 'pm-1' });
    await expect(sendMail({ driver: 'postmark', apiKey: 'tok', from: 'a@b.co' }, mail, f.impl)).resolves.toBe('pm-1');
    expect((f.calls[0]!.init.headers as Record<string, string>)['X-Postmark-Server-Token']).toBe('tok');
  });

  it('un 422 no se reintenta y un 503 sí', async () => {
    await expect(sendMail({ driver: 'resend', apiKey: 'k', from: 'a@b.co' }, mail, fakeFetch(422, { message: 'invalid to' }).impl)).rejects.toMatchObject({ retryable: false });
    const err = await sendMail({ driver: 'resend', apiKey: 'k', from: 'a@b.co' }, mail, fakeFetch(503, {}).impl).catch((e) => e);
    expect(err).toBeInstanceOf(MailSendError);
    expect(err.retryable).toBe(true);
  });

  it('exige MAIL_API_KEY cuando el proveedor es real', () => {
    expect(() => loadEnv({ NODE_ENV: 'development', DATABASE_URL: 'postgresql://x@localhost/x', MAIL_DRIVER: 'resend' } as NodeJS.ProcessEnv)).toThrow(/MAIL_API_KEY/);
  });
});

describe('Plantillas de cuenta y soporte', () => {
  it('verificación de correo con botón y enlace absoluto', () => {
    const { html, text } = renderTransactionalEmail('EMAIL_VERIFICATION', 'Confirma tu correo', { link: 'https://travelcol.online/verificar-correo?token=t' }, 'https://travelcol.online');
    expect(html).toContain('Confirmar mi correo');
    expect(text).toContain('https://travelcol.online/verificar-correo?token=t');
  });

  it('mensaje de negocio con enlace relativo se vuelve absoluto y escapa HTML', () => {
    const { html } = renderTransactionalEmail('business-message', 'Mensaje', { business: '<b>Café</b>', link: '/cuenta/mensajes/1' }, 'https://travelcol.online');
    expect(html).toContain('https://travelcol.online/cuenta/mensajes/1');
    expect(html).not.toContain('<b>Café</b>');
  });
});

describe('Alertas de operación', () => {
  it('sin problemas no hay alertas', () => {
    expect(alertLines({ stalePayments: 0, invalidSignatures: 0, failedEmails: 0, failedDisbursements: 0 })).toEqual([]);
  });
  it('una línea por cada problema', () => {
    expect(alertLines({ stalePayments: 2, invalidSignatures: 1, failedEmails: 0, failedDisbursements: 3 })).toHaveLength(3);
  });
});
