import { Module } from '@nestjs/common';
import { AdminBusinessesController, BusinessCommunityController, BusinessesController, MyBusinessesController } from './businesses.controller';
import { BusinessDiscoveryService } from './business-discovery.service';
import { BusinessesService } from './businesses.service';

@Module({
  controllers: [BusinessesController, MyBusinessesController, BusinessCommunityController, AdminBusinessesController],
  providers: [BusinessesService, BusinessDiscoveryService],
  exports: [BusinessesService],
})
export class BusinessesModule {}
