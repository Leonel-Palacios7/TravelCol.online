import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JobsService } from './jobs.service';
import { BusinessesModule } from '../businesses/businesses.module';
import { PayoutsModule } from '../payouts/payouts.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({ imports: [ScheduleModule.forRoot(), BusinessesModule, PayoutsModule, PaymentsModule], providers: [JobsService] })
export class JobsModule {}
