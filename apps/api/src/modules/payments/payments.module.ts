import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PagoPruebaController } from './pago-prueba.controller';
import { PaymentsService } from './payments.service';
import { WompiClient } from './wompi.client';
import { BusinessesModule } from '../businesses/businesses.module';

@Module({ imports: [BusinessesModule], controllers: [PaymentsController, PagoPruebaController], providers: [PaymentsService, WompiClient], exports: [PaymentsService] })
export class PaymentsModule {}
