import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';
import { PrismaService } from '../../common/prisma.service';
import { MAX_MAIL_ATTEMPTS, NotificationsService } from '../notifications/notifications.service';

export interface OpsSnapshot {
  /** Pagos creados o pendientes hace más de 2 horas (el turista pagó y no llegó confirmación, o abandonó). */
  stalePayments: number;
  /** Eventos de pago recibidos con firma inválida desde la revisión anterior. */
  invalidSignatures: number;
  /** Correos que agotaron sus intentos. */
  failedEmails: number;
  /** Pagos a proveedores u hoteles rechazados por el banco o por Wompi. */
  failedDisbursements: number;
}

const REPEAT_MS = 6 * 3_600_000;

/** Convierte la foto de la operación en líneas de alerta (vacío = todo en orden). */
export function alertLines(s: OpsSnapshot): string[] {
  const lines: string[] = [];
  if (s.stalePayments) lines.push(`• ${s.stalePayments} pago(s) llevan más de 2 h sin confirmarse. Revisa Administración → Pagos.`);
  if (s.invalidSignatures) lines.push(`• ${s.invalidSignatures} evento(s) de pago con firma inválida. Puede ser un secreto mal configurado o un intento de fraude.`);
  if (s.failedEmails) lines.push(`• ${s.failedEmails} correo(s) no se pudieron enviar. Revisa la configuración del proveedor de correo.`);
  if (s.failedDisbursements) lines.push(`• ${s.failedDisbursements} pago(s) a proveedores fallaron. Revisa Administración → Pagos a proveedores.`);
  return lines;
}

/**
 * Vigila la operación y avisa a la administración (notificación interna) y, si está
 * configurado, a un canal externo (OPS_ALERT_WEBHOOK_URL). La misma situación no se repite
 * antes de 6 horas, salvo que cambie.
 */
@Injectable()
export class OpsAlertsService {
  private readonly logger = new Logger('Alertas');
  private lastCheck = new Date();
  private lastFingerprint = '';
  private lastSentAt = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async snapshot(since: Date): Promise<OpsSnapshot> {
    const [stalePayments, invalidSignatures, failedEmails, failedDisbursements] = await Promise.all([
      this.prisma.payment.count({ where: { status: { in: ['CREATED', 'PENDING'] }, createdAt: { lt: new Date(Date.now() - 2 * 3_600_000) } } }),
      this.prisma.paymentWebhookEvent.count({ where: { signatureValid: false, receivedAt: { gte: since } } }),
      this.prisma.emailOutbox.count({ where: { status: 'PENDING', attempts: { gte: MAX_MAIL_ATTEMPTS } } }),
      this.prisma.disbursement.count({ where: { status: 'FAILED' } }),
    ]);
    return { stalePayments, invalidSignatures, failedEmails, failedDisbursements };
  }

  async check(): Promise<number> {
    const since = this.lastCheck;
    this.lastCheck = new Date();
    const s = await this.snapshot(since);
    const lines = alertLines(s);
    if (!lines.length) {
      this.lastFingerprint = '';
      return 0;
    }
    const fingerprint = JSON.stringify(s);
    if (fingerprint === this.lastFingerprint && Date.now() - this.lastSentAt < REPEAT_MS) return 0;
    this.lastFingerprint = fingerprint;
    this.lastSentAt = Date.now();

    const title = 'Alerta de operación en TravelCol';
    const body = lines.join('\n');
    await this.notifications.notifyAdmins({ type: 'OPS_ALERT', title, body, link: '/admin/pagos' });
    await this.sendWebhook(`*${title}*\n${body}`);
    return lines.length;
  }

  private async sendWebhook(text: string) {
    const url = env().OPS_ALERT_WEBHOOK_URL;
    if (!url) return;
    try {
      // `text` lo leen Slack, Google Chat y Teams; `content`, Discord.
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, content: text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) this.logger.warn(`El webhook de alertas respondió ${res.status}`);
    } catch (e) {
      this.logger.warn(`No se pudo enviar la alerta externa: ${(e as Error).message}`);
    }
  }
}
