import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { env } from '../../config/env';
import { z } from 'zod';
import { eventAdminListSchema, eventCreateSchema, eventRejectSchema, eventSearchSchema } from '@travelcol/contracts';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { EventsService } from './events.service';

const slugParam = z.string().regex(/^[a-z0-9-]{3,120}$/);

@ApiTags('Eventos')
@Public()
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /** Próximos eventos publicados (los que no han terminado), del más cercano al más lejano. */
  @Get()
  list(@Query(new ZodPipe(eventSearchSchema)) q: z.output<typeof eventSearchSchema>) {
    return this.events.upcoming(q);
  }

  @Get(':slug')
  one(@Param('slug', new ZodPipe(slugParam)) slug: string) {
    return this.events.bySlug(slug);
  }
}

@ApiTags('Eventos')
@Controller('me/events')
export class MyEventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.events.mine(user.id);
  }

  /** Cualquier cuenta puede proponer un evento; queda en revisión hasta que la administración lo apruebe. */
  @Throttle({ default: { limit: () => env().EVENTS_THROTTLE_LIMIT, ttl: 3_600_000 } })
  @Post()
  @ApiZodBody(eventCreateSchema)
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(eventCreateSchema)) body: z.output<typeof eventCreateSchema>) {
    return this.events.create(user.id, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.cancelMine(user.id, id);
  }
}

@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin/events')
export class AdminEventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list(@Query(new ZodPipe(eventAdminListSchema)) q: z.output<typeof eventAdminListSchema>) {
    return this.events.adminList(q.status, q.page);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.review(user.id, id, 'PUBLISHED');
  }

  @Post(':id/reject')
  @HttpCode(200)
  @ApiZodBody(eventRejectSchema)
  reject(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(eventRejectSchema)) body: z.output<typeof eventRejectSchema>) {
    return this.events.review(user.id, id, 'REJECTED', body.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.review(user.id, id, 'CANCELLED');
  }
}
