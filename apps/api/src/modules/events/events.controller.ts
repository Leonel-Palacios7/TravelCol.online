import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { eventListQuerySchema, eventModerationSchema, eventProposalSchema, EVENT_STATUSES } from '@travelcol/contracts';
import { AppRequest, AuthUser, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { EventsService } from './events.service';

const uuid = new ParseUUIDPipe();
const adminQuery = z.object({ status: z.enum(EVENT_STATUSES).default('PENDING') }).strict();

/** Calendario público de eventos por municipio y propuestas de organizadores. */
@ApiTags('Eventos')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /** Próximos eventos publicados (incluye los que están en curso). */
  @Public()
  @Get()
  list(@Query(new ZodPipe(eventListQuerySchema)) q: z.output<typeof eventListQuerySchema>) {
    return this.events.listUpcoming(q);
  }

  @Public()
  @Get('by-slug/:slug')
  async detail(@Param('slug') slug: string) {
    const e = await this.events.findPublished(slug.slice(0, 160));
    if (!e) throw new NotFoundException('Evento no encontrado');
    return e;
  }

  /** Un organizador propone su evento: queda pendiente de revisión, nada se publica sin moderación. */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('proposals')
  @ApiZodBody(eventProposalSchema)
  propose(@Body(new ZodPipe(eventProposalSchema)) body: z.output<typeof eventProposalSchema>, @Req() req: AppRequest) {
    return this.events.propose(body, req.user?.id ?? null);
  }

  @Roles('ADMIN', 'SUPPORT')
  @Get('admin/list')
  adminList(@Query(new ZodPipe(adminQuery)) q: z.output<typeof adminQuery>) {
    return this.events.adminList(q.status);
  }

  @Roles('ADMIN', 'SUPPORT')
  @Patch('admin/:id')
  @ApiZodBody(eventModerationSchema)
  moderate(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(eventModerationSchema)) b: z.output<typeof eventModerationSchema>) {
    return this.events.moderate(u, id, b);
  }
}
