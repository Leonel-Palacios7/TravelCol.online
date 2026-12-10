import { Injectable, Logger } from '@nestjs/common';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { Prisma } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';
import { renderSaleEmail, renderTransactionalEmail, type SaleEmail } from './mail-template';
import { MailSendError, sendMail } from './mail-transport';

/** Carpeta donde, en desarrollo, se guarda cada correo como HTML para poder abrirlo en el navegador. */
/** Intentos por correo antes de darlo por fallido (queda visible para administración). */
export const MAX_MAIL_ATTEMPTS = 5;

export const MAIL_PREVIEW_DIR = path.join(os.tmpdir(), 'travelcol-correos');

interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string;
}

/**
 * Notificaciones internas (persistidas) + bandeja de salida de correo (outbox).
 * MAIL_DRIVER=resend o postmark envía de verdad por la API del proveedor (mail-transport.ts).
 * MAIL_DRIVER=log solo guarda una vista previa (desarrollo). Cada correo se reintenta hasta 5 veces.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Mailer');
  constructor(private readonly prisma: PrismaService) {}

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
  ) {
    const db = tx ?? this.prisma;
    await db.emailOutbox.create({ data: { toEmail: to, template, subject, payload } });
  }

  /**
   * Correo de compra con la marca (reservas, hospedaje y planes). Se encola en la misma
   * transacción que confirma la venta: si la venta se revierte, el correo tampoco sale.
   */
  async queueSaleEmail(to: string, template: string, subject: string, data: SaleEmail, tx?: Tx) {
    const { html, text } = renderSaleEmail(data, env().WEB_URL);
    await this.queueEmail(to, template, subject, { ...data, html, text } as unknown as Prisma.InputJsonValue, tx);
  }

  /** Despacha la bandeja pendiente: por la API del proveedor o, en desarrollo, como vista previa. */
  async dispatchPending(limit = 20) {
    const cfg = env();
    if (cfg.MAIL_DRIVER === 'disabled') return 0;
    const pending = await this.prisma.emailOutbox.findMany({
      where: { status: 'PENDING', attempts: { lt: MAX_MAIL_ATTEMPTS } },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
    for (const mail of pending) {
      const payload = (mail.payload ?? {}) as Record<string, unknown>;
      const rendered =
        typeof payload.html === 'string' && typeof payload.text === 'string'
          ? { html: payload.html, text: payload.text }
          : renderTransactionalEmail(mail.template, mail.subject, payload, cfg.WEB_URL);

      if (cfg.MAIL_DRIVER === 'resend' || cfg.MAIL_DRIVER === 'postmark') {
        try {
          await sendMail(
            { driver: cfg.MAIL_DRIVER, apiKey: cfg.MAIL_API_KEY, from: cfg.MAIL_FROM, replyTo: cfg.MAIL_REPLY_TO },
            cfg.MAIL_REDIRECT_TO
              ? { to: cfg.MAIL_REDIRECT_TO, subject: `[Para ${mail.toEmail}] ${mail.subject}`, ...rendered }
              : { to: mail.toEmail, subject: mail.subject, ...rendered },
          );
          await this.prisma.emailOutbox.update({
            where: { id: mail.id },
            data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 }, lastError: null },
          });
        } catch (e) {
          const retryable = e instanceof MailSendError ? e.retryable : true;
          const lastError = (e as Error).message.slice(0, 500);
          await this.prisma.emailOutbox.update({
            where: { id: mail.id },
            // Un error permanente agota los intentos de una vez: no se insiste con una dirección inválida.
            data: retryable ? { attempts: { increment: 1 }, lastError } : { attempts: MAX_MAIL_ATTEMPTS, lastError },
          });
          this.logger.warn(`Correo ${mail.id} (${mail.template}) no enviado: ${lastError}`);
        }
        continue;
      }

      if (cfg.NODE_ENV === 'production') {
        // MAIL_DRIVER=log en producción: no se simula el envío. Queda pendiente y visible.
        await this.prisma.emailOutbox.update({
          where: { id: mail.id },
          data: { attempts: { increment: 1 }, lastError: 'Proveedor de correo no configurado (MAIL_DRIVER=log)' },
        });
        continue;
      }
      // Desarrollo: cada correo se guarda como HTML para revisarlo en el navegador.
      try {
        mkdirSync(MAIL_PREVIEW_DIR, { recursive: true });
        const archivo = path.join(MAIL_PREVIEW_DIR, `${mail.createdAt.toISOString().replace(/[:.]/g, '-')}-${mail.template}-${mail.id.slice(0, 8)}.html`);
        writeFileSync(archivo, rendered.html, 'utf8');
        this.logger.log(`[DEV] Correo "${mail.subject}" para ${mail.toEmail} → ${archivo}`);
      } catch (e) {
        this.logger.warn(`[DEV] No se pudo guardar la vista previa del correo: ${(e as Error).message}`);
      }
      await this.prisma.emailOutbox.update({
        where: { id: mail.id },
        data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } },
      });
    }
    return pending.length;
  }
}
