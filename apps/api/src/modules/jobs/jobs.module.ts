import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JobsService } from './jobs.service';
import { BusinessesModule } from '../businesses/businesses.module';

@Module({ imports: [ScheduleModule.forRoot(), BusinessesModule], providers: [JobsService] })
export class JobsModule {}
