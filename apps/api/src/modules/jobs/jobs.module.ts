import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JobsService } from './jobs.service';
import { OpsAlertsService } from './ops-alerts.service';
import { BusinessesModule } from '../businesses/businesses.module';

@Module({ imports: [ScheduleModule.forRoot(), BusinessesModule], providers: [JobsService, OpsAlertsService] })
export class JobsModule {}
