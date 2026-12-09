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
import { OpsAlertsService } from './ops-alerts.service';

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
    private readonly alerts: OpsAlertsService,
  ) {}

  /** Envía a Wompi los pagos a proveedores y hoteles y consulta los que están en el banco. */
  @Interval(60_000)
  disburse() {
    return this.once('pagos-a-proveedores', () => this.payouts.process());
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

  /** Pagos atascados, firmas inválidas, correos y pagos a proveedores fallidos. */
  @Interval(15 * 60_000)
  opsAlerts() {
    return this.once('alertas-operacion', () => this.alerts.check());
  }
}
