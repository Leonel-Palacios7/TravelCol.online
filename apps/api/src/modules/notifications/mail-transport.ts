/**
 * Envío real de correo por la API HTTP del proveedor (sin dependencias: usa fetch).
 * Proveedores soportados:
 *   - resend   → https://resend.com       (MAIL_API_KEY = "re_...")
 *   - postmark → https://postmarkapp.com  (MAIL_API_KEY = token del servidor)
 * Ambos exigen verificar el dominio del remitente (SPF y DKIM) antes de enviar.
 */
export interface OutgoingMail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailConfig {
  driver: 'resend' | 'postmark';
  apiKey: string;
  from: string;
  replyTo?: string;
}

export class MailSendError extends Error {
  constructor(
    message: string,
    /** false = no tiene sentido reintentar (p. ej. dirección inválida o llave rechazada). */
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 15_000;

export async function sendMail(cfg: MailConfig, mail: OutgoingMail, fetchImpl: typeof fetch = fetch): Promise<string | undefined> {
  const req: { url: string; headers: Record<string, string>; body: Record<string, unknown> } =
    cfg.driver === 'resend'
      ? {
          url: 'https://api.resend.com/emails',
          headers: { Authorization: `Bearer ${cfg.apiKey}` },
          body: { from: cfg.from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}) },
        }
      : {
          url: 'https://api.postmarkapp.com/email',
          headers: { 'X-Postmark-Server-Token': cfg.apiKey, Accept: 'application/json' },
          body: { From: cfg.from, To: mail.to, Subject: mail.subject, HtmlBody: mail.html, TextBody: mail.text, MessageStream: 'outbound', ...(cfg.replyTo ? { ReplyTo: cfg.replyTo } : {}) },
        };

  let res: Response;
  try {
    res = await fetchImpl(req.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...req.headers },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new MailSendError(`Sin respuesta del proveedor de correo: ${(e as Error).message}`, true);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const detail = String(data.message ?? data.Message ?? res.statusText).slice(0, 300);
    // 429 y 5xx son temporales; 4xx (llave, remitente o destinatario inválidos) no.
    throw new MailSendError(`Proveedor de correo respondió ${res.status}: ${detail}`, res.status === 429 || res.status >= 500);
  }
  const id = data.id ?? data.MessageID;
  return typeof id === 'string' ? id : undefined;
}
