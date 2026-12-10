import { Module } from '@nestjs/common';
import { DashboardsController } from './dashboards.controller';
import { DashboardsService } from './dashboards.service';
import { MovementsService } from './movements.service';

@Module({ controllers: [DashboardsController], providers: [DashboardsService, MovementsService] })
export class DashboardsModule {}
