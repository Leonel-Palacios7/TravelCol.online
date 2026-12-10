import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AvatarService } from './avatar.service';

@Module({ controllers: [UsersController], providers: [UsersService, AvatarService] })
export class UsersModule {}
