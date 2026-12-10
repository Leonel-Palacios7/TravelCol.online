import { Global, Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { AlertsService } from './alerts.service';

@Global()
@Module({ providers: [NotificationsService, AlertsService], exports: [NotificationsService, AlertsService] })
export class NotificationsModule {}
