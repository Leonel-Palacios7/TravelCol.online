import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { agencyCancelSchema, agencyDeliverSchema, agencyOrderCreateSchema, agencyOrderListSchema, agencyPaySchema, agencyQuoteSchema } from '@travelcol/contracts';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { AgencyService } from './agency.service';

@ApiTags('Agencia digital')
@Controller('agency')
export class AgencyController {
  constructor(private readonly agency: AgencyService) {}

  @Public()
  @Get('services')
  @ApiOperation({ summary: 'Servicios digitales que TravelCol presta a los negocios (se cotizan por pedido)' })
  services() {
    return this.agency.services();
  }
}

@ApiTags('Agencia digital')
@Controller('me/agency/orders')
export class MyAgencyController {
  constructor(private readonly agency: AgencyService) {}

  @Get()
  mine(@CurrentUser() u: AuthUser) {
    return this.agency.mine(u.id);
  }

  @Throttle({ default: { limit: 20, ttl: 3_600_000 } })
  @Post()
  @ApiZodBody(agencyOrderCreateSchema)
  @ApiOperation({ summary: 'El dueño de un negocio pide un servicio de la agencia' })
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(agencyOrderCreateSchema)) body: z.output<typeof agencyOrderCreateSchema>) {
    return this.agency.create(u.id, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.agency.cancelMine(u.id, id);
  }
}

@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin/agency/orders')
export class AdminAgencyController {
  constructor(private readonly agency: AgencyService) {}

  @Get()
  list(@Query(new ZodPipe(agencyOrderListSchema)) q: z.output<typeof agencyOrderListSchema>) {
    return this.agency.adminList(q.status, q.page);
  }

  @Post(':id/quote')
  @HttpCode(200)
  @ApiZodBody(agencyQuoteSchema)
  quote(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(agencyQuoteSchema)) body: z.output<typeof agencyQuoteSchema>) {
    return this.agency.quote(u.id, id, body);
  }

  @Roles('ADMIN')
  @Post(':id/pay')
  @HttpCode(200)
  @ApiZodBody(agencyPaySchema)
  pay(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(agencyPaySchema)) body: z.output<typeof agencyPaySchema>) {
    return this.agency.pay(u.id, id, body);
  }

  @Post(':id/deliver')
  @HttpCode(200)
  @ApiZodBody(agencyDeliverSchema)
  deliver(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(agencyDeliverSchema)) body: z.output<typeof agencyDeliverSchema>) {
    return this.agency.deliver(u.id, id, body.notes);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiZodBody(agencyCancelSchema)
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(agencyCancelSchema)) body: z.output<typeof agencyCancelSchema>) {
    return this.agency.adminCancel(u.id, id, body.reason);
  }
}
