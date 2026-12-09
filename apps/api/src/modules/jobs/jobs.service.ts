import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { env } from '../../config/env';
import { PrismaService } from '../../common/prisma.service';
import { IDEMPOTENCY_TTL_MS } from '../../common/idempotency';
import { BookingsService } from '../bookings/bookings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SessionService } from '../auth/session.service';
import { BusinessesService } from '../businesses/businesses.service';
import { LodgingService } from '../businesses/lodging.service';
import { TrustService } from '../businesses/trust.service';
import { PayoutsService } from '../payouts/payouts.service';
import { PaymentsService } from '../payments/payments.service';
import { AlertsService } from '../notifications/alerts.service';

/**
 * Trabajos periódicos. En producción corren en el proceso `worker` (dist/worker.js) y la API
 * arranca con JOBS_ENABLED=false. Cada trabajo toma un candado consultivo de PostgreSQL
 * (pg_try_advisory_xact_lock): si por error hay dos workers, solo uno ejecuta cada tarea a la vez.
 * Además las tareas son idempotentes (actualizaciones condicionales).
 */
@Injectable()
export class JobsService {
  private readonly logger = new Logger('Jobs');
  private running = new Set<string>();

  private async once(name: string, fn: () => Promise<number | void>) {
    if (!env().JOBS_ENABLED || this.running.has(name)) return;
    this.running.add(name);
    try {
      // El candado vive mientras dure la transacción; la tarea usa otras conexiones del pool.
      const n = await this.prisma.$transaction(
        async (tx) => {
          const [lock] = await tx.$queryRaw<{ ok: boolean }[]>`SELECT pg_try_advisory_xact_lock(hashtext(${'travelcol:job:' + name})) AS ok`;
          return lock?.ok ? await fn() : undefined;
        },
        { timeout: 10 * 60_000, maxWait: 5_000 },
      );
      if (typeof n === 'number' && n > 0) this.logger.log(`${name}: ${n} registro(s)`);
    } catch (e) {
      this.logger.error({ err: e }, `${name} falló`);
      await this.alerts.enviar(`job:${name}`, `Falló la tarea "${name}"`, String((e as Error)?.message ?? e).slice(0, 400), 'critica').catch(() => undefined);
    } finally {
      this.running.delete(name);
    }
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
    private readonly sessions: SessionService,
    private readonly businesses: BusinessesService,
    private readonly lodging: LodgingService,
    private readonly trust: TrustService,
    private readonly payouts: PayoutsService,
    private readonly payments: PaymentsService,
    private readonly alerts: AlertsService,
  ) {}

  /** Conciliación con Wompi de pagos pendientes (por si el webhook no llegó). */
  @Interval(15 * 60_000)
  reconcilePayments() {
    return this.once('conciliar-pagos', () => this.payments.reconcilePending());
  }

  /** Vigilancia: avisa al equipo si hay pagos atascados o correos que no salen. */
  @Interval(30 * 60_000)
  watch() {
    return this.once('vigilancia', () => this.checkHealth());
  }

  async checkHealth(now = new Date()) {
    const [stale, failedMail, stuckMail] = await Promise.all([
      this.prisma.payment.count({ where: { status: { in: ['CREATED', 'PENDING'] }, createdAt: { lt: new Date(now.getTime() - 2 * 3_600_000), gt: new Date(now.getTime() - 7 * 86_400_000) } } }),
      this.prisma.emailOutbox.count({ where: { status: 'FAILED', createdAt: { gt: new Date(now.getTime() - 86_400_000) } } }),
      this.prisma.emailOutbox.count({ where: { status: 'PENDING', createdAt: { lt: new Date(now.getTime() - 3_600_000) } } }),
    ]);
    let n = 0;
    if (stale > 0 && (await this.alerts.enviar('pagos-atascados', 'Pagos pendientes hace más de 2 horas', `${stale} pago(s) siguen sin confirmar. Revisa el webhook de Wompi y la conciliación.`, 'aviso', now.getTime()))) n++;
    if (failedMail + stuckMail > 0 && (await this.alerts.enviar('correo', 'Correos que no salen', `${failedMail} fallido(s) en 24 h y ${stuckMail} pendiente(s) hace más de 1 hora. Revisa MAIL_DRIVER y SMTP_URL.`, 'aviso', now.getTime()))) n++;
    return n;
  }

  @Interval(60_000)
  expireHolds() {
    return this.once('expirar-reservas', () => this.bookings.expireHolds());
  }

  /** Libera las habitaciones apartadas cuyo pago no llegó a tiempo. */
  @Interval(60_000)
  expireLodgingHolds() {
    return this.once('expirar-hospedaje', () => this.lodging.expireHolds());
  }

  @Interval(10 * 60_000)
  completePast() {
    return this.once('completar-reservas', async () => {
      const a = await this.bookings.completePast();
      const b = await this.lodging.completePast();
      return (typeof a === 'number' ? a : 0) + b;
    });
  }

  /** Pago a terceros: crea las transferencias vencidas y las envía a Wompi. */
  @Interval(5 * 60_000)
  payoutsRun() {
    return this.once('pagos-a-terceros', async () => (await this.payouts.schedule()) + (await this.payouts.sendDue()));
  }

  @Interval(30_000)
  dispatchMail() {
    return this.once('despachar-correo', () => this.notifications.dispatchPending());
  }

  /** Suscripciones del directorio: emite cuotas, marca vencidas y desactiva negocios morosos. */
  @Interval(60 * 60_000)
  billBusinesses() {
    return this.once('facturar-negocios', async () => {
      const r = await this.businesses.runBilling();
      return r.issued + r.overdue + r.suspended;
    });
  }

  /** Negocios en línea: quien quitó el registro TXT de su dominio pierde el sello. */
  @Interval(24 * 3_600_000)
  recheckDomains() {
    return this.once('revisar-dominios', () => this.businesses.recheckDomains());
  }

  /** Tiempo y tasa de respuesta de los negocios: las conversaciones sin respuesta envejecen y cuentan. */
  @Interval(6 * 3_600_000)
  responseMetrics() {
    return this.once('tiempo-respuesta', () => this.trust.recalcAllResponses());
  }

  @Interval(6 * 3_600_000)
  purgeSessions() {
    return this.once('purgar-sesiones', async () => {
      await this.sessions.purgeExpired();
      // Claves Idempotency-Key vencidas (24 h).
      const r = await this.prisma.idempotencyRecord.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - IDEMPOTENCY_TTL_MS) } } });
      return r.count;
    });
  }
}
