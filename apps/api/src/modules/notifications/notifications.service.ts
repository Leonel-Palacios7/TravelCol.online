import { Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTransport, type Transporter } from 'nodemailer';
import { renderEmail } from './email-templates';
import { Prisma } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';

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
  ) {
    const db = tx ?? this.prisma;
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
      try {
        if (env().MAIL_DRIVER === 'smtp') {
          await this.smtp().sendMail({ from: env().MAIL_FROM, to: mail.toEmail, subject: mail.subject, html, text });
        } else if (env().NODE_ENV === 'production') {
          // Sin proveedor configurado: no se simula el envío. Queda pendiente y visible.
          await this.prisma.emailOutbox.update({
            where: { id: mail.id },
            data: { attempts: { increment: 1 }, lastError: 'Proveedor de correo no configurado' },
          });
          continue;
        } else {
          this.logger.log(`[DEV] Correo "${mail.subject}" para ${mail.toEmail}`);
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
        await this.prisma.emailOutbox.update({
          where: { id: mail.id },
          data: { attempts, status: attempts >= 5 ? 'FAILED' : 'PENDING', lastError: String((e as Error).message ?? e).slice(0, 500) },
        });
        this.logger.warn(`No se pudo enviar "${mail.subject}": ${(e as Error).message}`);
      }
    }
    return pending.length;
  }
}
