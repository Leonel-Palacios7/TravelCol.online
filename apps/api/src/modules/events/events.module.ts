import { Module } from '@nestjs/common';
import { AdminEventsController, EventsController, MyEventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({ controllers: [EventsController, MyEventsController, AdminEventsController], providers: [EventsService] })
export class EventsModule {}
