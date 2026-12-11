import { Module } from '@nestjs/common';
import { AdminExtrasController, ExtrasController, MyExtrasController } from './extras.controller';
import { ExtrasService } from './extras.service';

@Module({ controllers: [ExtrasController, MyExtrasController, AdminExtrasController], providers: [ExtrasService], exports: [ExtrasService] })
export class ExtrasModule {}
