import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { IdiomaInterceptor } from './common/i18n-en';
import { ModuloGuard } from './common/modulos';
import { ThrottlerGuard } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { env } from './config/env';
import { CommonModule } from './common/common.module';
import { RateLimitModule } from './common/rate-limit.module';
import { CsrfGuard, RolesGuard, SessionGuard } from './common/guards';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { AuthModule } from './modules/auth/auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { StorageModule } from './modules/storage/storage.module';
import { FinanceModule } from './modules/finance/finance.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { ProvidersModule } from './modules/providers/providers.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { UsersModule } from './modules/users/users.module';
import { AdminModule } from './modules/admin/admin.module';
import { SupportModule } from './modules/support/support.module';
import { EventsModule } from './modules/events/events.module';
import { TripsModule } from './modules/trips/trips.module';
import { AgencyModule } from './modules/agency/agency.module';
import { ExtrasModule } from './modules/extras/extras.module';
<<<<<<< HEAD
import { ConveniosModule } from './modules/convenios/convenios.module';
=======
>>>>>>> origin/main
import { HealthModule } from './modules/health/health.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { PayoutsModule } from './modules/payouts/payouts.module';
import { DashboardsModule } from './modules/dashboards/dashboards.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env().LOG_LEVEL,
        genReqId: (req: IncomingMessage) => {
          const header = req.headers['x-request-id'];
          return typeof header === 'string' && /^[\w-]{8,64}$/.test(header) ? header : randomUUID();
        },
        // Nunca registrar cookies, credenciales ni firmas.
        redact: {
          paths: ['req.headers.cookie', 'req.headers.authorization', 'req.headers["x-csrf-token"]', 'req.headers["x-event-checksum"]', 'res.headers["set-cookie"]'],
          censor: '[REDACTADO]',
        },
        autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/api/v1/health') },
        transport: env().NODE_ENV === 'development' ? { target: 'pino-pretty', options: { singleLine: true } } : undefined,
      },
    }),
    // Límite de peticiones; compartido entre instancias vía Valkey/Redis cuando REDIS_URL existe.
    RateLimitModule,
    CommonModule,
    NotificationsModule,
    StorageModule,
    AuthModule,
    FinanceModule,
    ReviewsModule,
    BookingsModule,
    // ProvidersModule antes que CatalogModule: /providers/me debe registrarse antes de /providers/:slug.
    ProvidersModule,
    PayoutsModule,
    CatalogModule,
    PaymentsModule,
    UsersModule,
    AdminModule,
    BusinessesModule,
    DashboardsModule,
    SupportModule,
    EventsModule,
    TripsModule,
    AgencyModule,
<<<<<<< HEAD
    ExtrasModule, ConveniosModule,
=======
    ExtrasModule,
>>>>>>> origin/main
    HealthModule,
    JobsModule,
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: IdiomaInterceptor },
    { provide: APP_GUARD, useClass: ModuloGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
