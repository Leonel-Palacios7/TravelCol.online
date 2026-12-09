import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';
import { NotificationsService } from './notifications.service';

export type NivelAlerta = 'info' | 'aviso' | 'critica';

/**
 * Alertas de operación para el equipo (no para usuarios): pagos atascados, correos fallidos,
 * trabajos del worker que fallan. Canales: notificación interna a ADMIN/SUPPORT (siempre),
 * correo a ALERTAS_CORREO y Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID), si están configurados.
 * Además, un webhook de Slack, Discord, Google Chat o Teams (OPS_ALERT_WEBHOOK_URL).
 * La misma alerta (clave) no se repite antes de 1 hora para no saturar.
 */
@Injectable()
export class AlertsService {
  private readonly logger = new Logger('Alertas');
  private readonly ultima = new Map<string, number>();
  static readonly SILENCIO_MS = 60 * 60_000;

  constructor(private readonly notifications: NotificationsService) {}

  canales() {
    const e = env();
    return { correo: Boolean(e.ALERTAS_CORREO), telegram: Boolean(e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_CHAT_ID), webhook: Boolean(e.OPS_ALERT_WEBHOOK_URL) };
  }

  /** Devuelve true si la alerta salió; false si estaba silenciada por repetida. */
  async enviar(clave: string, titulo: string, detalle: string, nivel: NivelAlerta = 'aviso', now = Date.now()): Promise<boolean> {
    const antes = this.ultima.get(clave);
    if (antes && now - antes < AlertsService.SILENCIO_MS) return false;
    this.ultima.set(clave, now);
    const prefijo = nivel === 'critica' ? '🔴' : nivel === 'aviso' ? '🟠' : 'ℹ️';
    this.logger.warn(`${titulo}: ${detalle}`);
    const tareas: Promise<unknown>[] = [
      this.notifications.notifyAdmins({ type: 'OPS_ALERT', title: `${prefijo} ${titulo}`.slice(0, 160), body: detalle.slice(0, 1000), link: '/admin' }),
    ];
    const e = env();
    if (e.ALERTAS_CORREO) {
      tareas.push(this.notifications.queueEmail(e.ALERTAS_CORREO, 'OPS_ALERT', `[TravelCol] ${titulo}`, { Nivel: nivel, Detalle: detalle, link: '/admin' }));
    }
    if (this.canales().telegram) tareas.push(this.telegram(`${prefijo} *TravelCol* · ${titulo}\n${detalle}`));
    if (e.OPS_ALERT_WEBHOOK_URL) tareas.push(this.webhook(e.OPS_ALERT_WEBHOOK_URL, `${prefijo} TravelCol · ${titulo}\n${detalle}`));
    const r = await Promise.allSettled(tareas);
    for (const x of r) if (x.status === 'rejected') this.logger.error(`Canal de alerta falló: ${String(x.reason)}`);
    return true;
  }

  /** Slack, Google Chat y Teams aceptan { text }; Discord usa { content } (máx. 2000 caracteres). */
  static cuerpoWebhook(url: string, texto: string) {
    const host = new URL(url).hostname;
    if (/(^|\.)discord(app)?\.com$/.test(host)) return { content: texto.slice(0, 1900) };
    return { text: texto.slice(0, 3500) };
  }

  private async webhook(url: string, texto: string) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(AlertsService.cuerpoWebhook(url, texto)),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Webhook de alertas respondió ${res.status}`);
  }

  private async telegram(texto: string) {
    const e = env();
    const res = await fetch(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: e.TELEGRAM_CHAT_ID, text: texto.slice(0, 4000), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Telegram respondió ${res.status}`);
  }
}
