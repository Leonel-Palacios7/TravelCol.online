import { Injectable, Logger } from '@nestjs/common';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { Prisma } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { PrismaService, Tx } from '../../common/prisma.service';
import { renderSaleEmail, type SaleEmail } from './mail-template';

/** Carpeta donde, en desarrollo, se guarda cada correo como HTML para poder abrirlo en el navegador. */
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
 * El envío real de correo NO está integrado: MAIL_DRIVER=log solo registra en el log
 * del servidor. Integrar un proveedor (SES, SendGrid, Postmark…) es requisito previo a producción.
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

  /** Despacha la bandeja pendiente. Con MAIL_DRIVER=log se registra (solo desarrollo). */
  async dispatchPending(limit = 20) {
    if (env().MAIL_DRIVER === 'disabled') return 0;
    const pending = await this.prisma.emailOutbox.findMany({
      where: { status: 'PENDING', attempts: { lt: 5 } },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
    for (const mail of pending) {
      if (env().NODE_ENV === 'production') {
        // Sin proveedor configurado: no se simula el envío. Queda pendiente y visible.
        await this.prisma.emailOutbox.update({
          where: { id: mail.id },
          data: { attempts: { increment: 1 }, lastError: 'Proveedor de correo no configurado' },
        });
        continue;
      }
      const payload = mail.payload as { html?: unknown } | null;
      if (payload && typeof payload.html === 'string') {
        // Correo con diseño: se guarda como archivo para revisarlo en el navegador.
        try {
          mkdirSync(MAIL_PREVIEW_DIR, { recursive: true });
          const archivo = path.join(MAIL_PREVIEW_DIR, `${mail.createdAt.toISOString().replace(/[:.]/g, '-')}-${mail.template}-${mail.id.slice(0, 8)}.html`);
          writeFileSync(archivo, payload.html, 'utf8');
          this.logger.log(`[DEV] Correo "${mail.subject}" para ${mail.toEmail} → ${archivo}`);
        } catch (e) {
          this.logger.warn(`[DEV] No se pudo guardar la vista previa del correo: ${(e as Error).message}`);
        }
      } else {
        this.logger.log(`[DEV] Correo "${mail.subject}" para ${mail.toEmail}: ${JSON.stringify(mail.payload)}`);
      }
      await this.prisma.emailOutbox.update({
        where: { id: mail.id },
        data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } },
      });
    }
    return pending.length;
  }
}
