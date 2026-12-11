import { Module } from '@nestjs/common';
import { AdminExtrasController, ExtrasController, MyExtrasController } from './extras.controller';
import { ExtrasService } from './extras.service';

<<<<<<< HEAD
@Module({ controllers: [ExtrasController, MyExtrasController, AdminExtrasController], providers: [ExtrasService], exports: [ExtrasService] })
=======
@Module({ controllers: [ExtrasController, MyExtrasController, AdminExtrasController], providers: [ExtrasService] })
>>>>>>> origin/main
export class ExtrasModule {}
