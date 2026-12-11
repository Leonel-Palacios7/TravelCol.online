import { BusinessStatsService } from './business-stats.service';
import { DomainVerifier } from './domain-verifier';
import { Module } from '@nestjs/common';
import { AdminBusinessesController, BusinessCommunityController, BusinessesController, MyBusinessesController } from './businesses.controller';
import { BusinessDiscoveryService } from './business-discovery.service';
import { AdminLodgingController, LodgingController } from './lodging.controller';
import { LodgingService } from './lodging.service';
import { BusinessesService } from './businesses.service';
import { BusinessMediaService } from './business-media.service';
import { BusinessLogoService } from './business-logo.service';
import { AdminTrustController, TrustController } from './trust.controller';
import { TrustService } from './trust.service';

@Module({
  controllers: [BusinessesController, MyBusinessesController, BusinessCommunityController, AdminBusinessesController, LodgingController, AdminLodgingController, TrustController, AdminTrustController],
  providers: [BusinessStatsService, BusinessesService, BusinessMediaService, BusinessLogoService, BusinessDiscoveryService, LodgingService, TrustService, DomainVerifier],
  exports: [BusinessesService, LodgingService, TrustService],
})
export class BusinessesModule {}
