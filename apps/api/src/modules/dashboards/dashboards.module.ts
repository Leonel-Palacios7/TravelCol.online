import { Module } from '@nestjs/common';
import { DashboardsController } from './dashboards.controller';
import { DashboardsService } from './dashboards.service';
import { LedgerService } from './ledger.service';

@Module({ controllers: [DashboardsController], providers: [DashboardsService, LedgerService] })
export class DashboardsModule {}
