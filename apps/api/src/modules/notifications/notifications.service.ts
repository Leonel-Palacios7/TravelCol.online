import { Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTransport, type Transporter } from 'nodemailer';
import { renderEmail } from './email-templates';
import { Prisma } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';
import { aIngles, idiomaPeticion, type Idioma } from '../../common/i18n-en';
import './i18n-correos';

/** Error del proveedor de correo que no se arregla reintentando (p. ej. destinatario inválido). */
export class PermanentMailError extends Error {}

export interface MailMessage {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Envío por API HTTP (Resend o Postmark), sin librerías. 4xx (salvo 429) = error permanente;
 * 5xx, 429 o red = transitorio (se reintenta en el siguiente ciclo, hasta 5 intentos).
 */
export async function sendViaApi(driver: 'resend' | 'postmark', apiKey: string, m: MailMessage, fetcher: typeof fetch = fetch) {
  const req: { url: string; headers: Record<string, string>; body: object } =
    driver === 'resend'
      ? {
          url: 'https://api.resend.com/emails',
          headers: { Authorization: `Bearer ${apiKey}` },
          body: { from: m.from, to: [m.to], subject: m.subject, html: m.html, text: m.text },
        }
      : {
          url: 'https://api.postmarkapp.com/email',
          headers: { 'X-Postmark-Server-Token': apiKey },
          body: { From: m.from, To: m.to, Subject: m.subject, HtmlBody: m.html, TextBody: m.text, MessageStream: 'outbound' },
        };
  const res = await fetcher(req.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...req.headers },
    body: JSON.stringify(req.body),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.ok) return;
  const detail = (await res.text().catch(() => '')).slice(0, 300);
  const msg = `${driver} respondió ${res.status}: ${detail}`;
  if (res.status >= 400 && res.status < 500 && res.status !== 429) throw new PermanentMailError(msg);
  throw new Error(msg);
}

interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string;
}

/**
 * Notificaciones internas (persistidas) + bandeja de salida de correo (outbox).
 * - MAIL_DRIVER=smtp: envía de verdad por SMTP (cualquier proveedor: SES, Brevo, Postmark…).
 * - MAIL_DRIVER=log: en desarrollo registra y, con MAIL_PREVIEW_DIR, guarda el HTML para revisarlo.
 *   En producción con log no se simula el envío: el correo queda pendiente y visible.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Mailer');
  private transport: Transporter | null = null;
  constructor(private readonly prisma: PrismaService) {}

  private smtp() {
    this.transport ??= createTransport(env().SMTP_URL);
    return this.transport;
  }

  async notify(input: NotifyInput, tx?: Tx) {
    const db = tx ?? this.prisma;
    await db.notification.create({ data: input });
  }

  async notifyAdmins(input: Omit<NotifyInput, 'userId'>, tx?: Tx) {
    const db = tx ?? this.prisma;
    const admins = await db.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPPORT'] }, status: 'ACTIVE' },
      select: { id: true },
    });
    if (admins.length === 0) return;
    await db.notification.createMany({ data: admins.map((a) => ({ ...input, userId: a.id })) });
  }

  async queueEmail(
    to: string,
    template: string,
    subject: string,
    payload: Prisma.InputJsonValue,
    tx?: Tx,
    /** 'peticion' = idioma de quien hace la petición (registro, PQR…); si no, el guardado del destinatario. */
    idioma?: Idioma | 'peticion',
  ) {
    const db = tx ?? this.prisma;
    let lang: Idioma = 'es';
    if (idioma === 'peticion') lang = idiomaPeticion() ?? 'es';
    else if (idioma) lang = idioma;
    else {
      const u = await db.user.findUnique({ where: { email: to }, select: { locale: true } });
      lang = u?.locale === 'en' ? 'en' : 'es';
    }
    if (lang === 'en' && payload && typeof payload === 'object' && !Array.isArray(payload)) {
      subject = aIngles(subject).slice(0, 200);
      payload = { ...(payload as Prisma.InputJsonObject), _locale: 'en' };
    }
    await db.emailOutbox.create({ data: { toEmail: to, template, subject, payload } });
  }

  /** Despacha la bandeja pendiente. Con MAIL_DRIVER=log se registra (solo desarrollo). */
  async dispatchPending(limit = 20) {
    if (env().MAIL_DRIVER === 'disabled') return 0;
    const pending = await this.prisma.emailOutbox.findMany({
      where: { status: 'PENDING', attempts: { lt: 5 } },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
    for (const mail of pending) {
      const { html, text } = renderEmail(mail.template, mail.subject, mail.payload, env().WEB_URL);
      // En desarrollo, MAIL_REDIRECT_TO manda todo a un solo buzón y deja ver a quién iba.
      const desvio = env().MAIL_REDIRECT_TO;
      const to = desvio || mail.toEmail;
      const subject = desvio ? `[Para: ${mail.toEmail}] ${mail.subject}`.slice(0, 250) : mail.subject;
      try {
        const driver = env().MAIL_DRIVER;
        if (driver === 'smtp') {
          await this.smtp().sendMail({ from: env().MAIL_FROM, to, subject, html, text });
        } else if (driver === 'resend' || driver === 'postmark') {
          await sendViaApi(driver, env().MAIL_API_KEY, { from: env().MAIL_FROM, to, subject, html, text });
        } else if (env().NODE_ENV === 'production') {
          // Sin proveedor configurado: no se simula el envío. Queda pendiente y visible.
          await this.prisma.emailOutbox.update({
            where: { id: mail.id },
            data: { attempts: { increment: 1 }, lastError: 'Proveedor de correo no configurado' },
          });
          continue;
        } else {
          this.logger.log(`[DEV] Correo "${subject}" para ${to}`);
          const dir = env().MAIL_PREVIEW_DIR;
          if (dir) {
            await mkdir(dir, { recursive: true });
            await writeFile(join(dir, `${mail.createdAt.toISOString().replace(/[:.]/g, '-')}-${mail.template}.html`), html);
          }
        }
        await this.prisma.emailOutbox.update({
          where: { id: mail.id },
          data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 }, lastError: null },
        });
      } catch (e) {
        const attempts = mail.attempts + 1;
        const permanent = e instanceof PermanentMailError;
        await this.prisma.emailOutbox.update({
          where: { id: mail.id },
          data: { attempts, status: permanent || attempts >= 5 ? 'FAILED' : 'PENDING', lastError: String((e as Error).message ?? e).slice(0, 500) },
        });
        this.logger.warn(`No se pudo enviar "${mail.subject}": ${(e as Error).message}`);
      }
    }
    return pending.length;
  }
}
