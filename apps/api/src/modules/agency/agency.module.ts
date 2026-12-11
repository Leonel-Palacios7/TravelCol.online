import { Module } from '@nestjs/common';
import { AdminAgencyController, AgencyController, MyAgencyController } from './agency.controller';
import { AgencyService } from './agency.service';

@Module({ controllers: [AgencyController, MyAgencyController, AdminAgencyController], providers: [AgencyService] })
export class AgencyModule {}
