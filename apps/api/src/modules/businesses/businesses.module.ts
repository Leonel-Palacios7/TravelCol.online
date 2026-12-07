import { Module } from '@nestjs/common';
import { AdminBusinessesController, BusinessCommunityController, BusinessesController, MyBusinessesController } from './businesses.controller';
import { BusinessDiscoveryService } from './business-discovery.service';
import { AdminLodgingController, LodgingController } from './lodging.controller';
import { LodgingService } from './lodging.service';
import { BusinessesService } from './businesses.service';

@Module({
  controllers: [BusinessesController, MyBusinessesController, BusinessCommunityController, AdminBusinessesController, LodgingController, AdminLodgingController],
  providers: [BusinessesService, BusinessDiscoveryService, LodgingService],
  exports: [BusinessesService, LodgingService],
})
export class BusinessesModule {}
