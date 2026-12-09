import { PayPalClient } from '../payments/paypal.client';
import { Module } from '@nestjs/common';
import { AdminBusinessesController, BusinessCommunityController, BusinessesController, MyBusinessesController } from './businesses.controller';
import { BusinessDiscoveryService } from './business-discovery.service';
import { AdminLodgingController, LodgingController } from './lodging.controller';
import { LodgingService } from './lodging.service';
import { BusinessesService } from './businesses.service';
import { AdminTrustController, TrustController } from './trust.controller';
import { TrustService } from './trust.service';

@Module({
  controllers: [BusinessesController, MyBusinessesController, BusinessCommunityController, AdminBusinessesController, LodgingController, AdminLodgingController, TrustController, AdminTrustController],
  providers: [BusinessesService, BusinessDiscoveryService, LodgingService, TrustService, PayPalClient],
  exports: [BusinessesService, LodgingService, TrustService],
})
export class BusinessesModule {}
