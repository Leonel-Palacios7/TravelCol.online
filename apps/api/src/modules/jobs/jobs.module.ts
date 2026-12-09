import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JobsService } from './jobs.service';
import { BusinessesModule } from '../businesses/businesses.module';
import { PayoutsModule } from '../payouts/payouts.module';

@Module({ imports: [ScheduleModule.forRoot(), BusinessesModule, PayoutsModule], providers: [JobsService] })
export class JobsModule {}
