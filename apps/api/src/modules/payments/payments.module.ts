import { WompiSimulatorService } from './wompi-simulator';
import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { WompiClient } from './wompi.client';
import { PaypalClient } from './paypal.client';
import { PaypalService } from './paypal.service';
import { BusinessesModule } from '../businesses/businesses.module';
import { ExtrasModule } from '../extras/extras.module';

@Module({ imports: [BusinessesModule, ExtrasModule], controllers: [PaymentsController], providers: [PaymentsService, WompiClient, PaypalClient, PaypalService, WompiSimulatorService], exports: [PaymentsService] })
export class PaymentsModule {}
