import { PermanentMailError, sendViaApi, type MailMessage } from '../../src/modules/notifications/notifications.service';
import { AlertsService } from '../../src/modules/notifications/alerts.service';

const msg: MailMessage = { from: 'TravelCol <no-responder@travelcol.online>', to: 'ana@prueba.test', subject: 'Hola', html: '<p>Hola</p>', text: 'Hola' };

function fakeFetch(status: number, calls: Array<{ url: string; init: RequestInit }>) {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 200 ? '{"id":"x"}' : '{"message":"error"}', { status });
  }) as unknown as typeof fetch;
}

describe('Correo por API (Resend y Postmark)', () => {
  it('Resend: Bearer y destinatarios en lista', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    await sendViaApi('resend', 're_123', msg, fakeFetch(200, calls));
    expect(calls[0]!.url).toBe('https://api.resend.com/emails');
    expect((calls[0]!.init.headers as Record<string, string>).Authorization).toBe('Bearer re_123');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({ to: ['ana@prueba.test'], subject: 'Hola', text: 'Hola' });
  });

  it('Postmark: token de servidor y campos con mayúscula', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    await sendViaApi('postmark', 'pm-token', msg, fakeFetch(200, calls));
    expect(calls[0]!.url).toBe('https://api.postmarkapp.com/email');
    expect((calls[0]!.init.headers as Record<string, string>)['X-Postmark-Server-Token']).toBe('pm-token');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({ To: 'ana@prueba.test', HtmlBody: '<p>Hola</p>', MessageStream: 'outbound' });
  });

  it('4xx es permanente (no se reintenta); 429 y 5xx son transitorios', async () => {
    await expect(sendViaApi('resend', 'k', msg, fakeFetch(422, []))).rejects.toBeInstanceOf(PermanentMailError);
    const e429 = await sendViaApi('resend', 'k', msg, fakeFetch(429, [])).catch((e: unknown) => e);
    expect(e429).toBeInstanceOf(Error);
    expect(e429).not.toBeInstanceOf(PermanentMailError);
    const e503 = await sendViaApi('postmark', 'k', msg, fakeFetch(503, [])).catch((e: unknown) => e);
    expect(e503).not.toBeInstanceOf(PermanentMailError);
  });
});

describe('Webhook de alertas', () => {
  it('Discord usa content; Slack, Google Chat y Teams usan text', () => {
    expect(AlertsService.cuerpoWebhook('https://discord.com/api/webhooks/1/abc', 'hola')).toEqual({ content: 'hola' });
    expect(AlertsService.cuerpoWebhook('https://hooks.slack.com/services/T/B/X', 'hola')).toEqual({ text: 'hola' });
    expect(AlertsService.cuerpoWebhook('https://chat.googleapis.com/v1/spaces/x/messages?key=k', 'hola')).toEqual({ text: 'hola' });
    expect((AlertsService.cuerpoWebhook('https://discord.com/api/webhooks/1/abc', 'x'.repeat(5000)) as { content: string }).content).toHaveLength(1900);
  });
});
