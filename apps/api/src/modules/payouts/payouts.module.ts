import { Global, Module } from '@nestjs/common';
import { PayoutsController } from './payouts.controller';
import { PayoutsService } from './payouts.service';
import { WompiPayoutsClient } from './wompi-payouts.client';

@Global()
@Module({ controllers: [PayoutsController], providers: [PayoutsService, WompiPayoutsClient], exports: [PayoutsService] })
export class PayoutsModule {}
