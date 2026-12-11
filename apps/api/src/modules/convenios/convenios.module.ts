import { Module } from '@nestjs/common';
import { AdminConveniosController, ConveniosController } from './convenios.controller';
import { ConveniosService } from './convenios.service';

@Module({ controllers: [ConveniosController, AdminConveniosController], providers: [ConveniosService] })
export class ConveniosModule {}
