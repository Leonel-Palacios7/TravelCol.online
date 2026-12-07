import { Module } from '@nestjs/common';
import { AdminBusinessesController, BusinessesController, MyBusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';

@Module({
  controllers: [BusinessesController, MyBusinessesController, AdminBusinessesController],
  providers: [BusinessesService],
  exports: [BusinessesService],
})
export class BusinessesModule {}
