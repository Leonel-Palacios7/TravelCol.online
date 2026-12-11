import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { EXTRA_PRECIOS, extraCancelSchema, extraCreateSchema, extraListSchema, extraPaySchema } from '@travelcol/contracts';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { ExtrasService } from './extras.service';

const vitrinaQuery = z.object({ destination: z.string().regex(/^[a-z0-9-]{2,80}$/).optional() }).strict();

@ApiTags('Extras a la carta')
@Controller('extras')
export class ExtrasController {
  constructor(private readonly extras: ExtrasService) {}

  @Public()
  @Get('precios')
  @ApiOperation({ summary: 'Precios de los extras (impulso de temporada por semana, evento destacado)' })
  precios() {
    return EXTRA_PRECIOS;
  }

  @Public()
  @Get('vitrina')
  @ApiOperation({ summary: 'Negocios con impulso de temporada vigente (vitrina del inicio, calendario y municipio)' })
  vitrina(@Query(new ZodPipe(vitrinaQuery)) q: z.output<typeof vitrinaQuery>) {
    return this.extras.vitrina(q.destination);
  }
}

@ApiTags('Extras a la carta')
@Controller('me/extras')
export class MyExtrasController {
  constructor(private readonly extras: ExtrasService) {}

  @Get()
  mine(@CurrentUser() u: AuthUser) {
    return this.extras.mine(u.id);
  }

  @Throttle({ default: { limit: 20, ttl: 3_600_000 } })
  @Post()
  @ApiZodBody(extraCreateSchema)
  @ApiOperation({ summary: 'Pide un impulso de temporada para un negocio o destaca un evento' })
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(extraCreateSchema)) body: z.output<typeof extraCreateSchema>) {
    return this.extras.create(u.id, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.extras.cancelMine(u.id, id);
  }
}

@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin/extras')
export class AdminExtrasController {
  constructor(private readonly extras: ExtrasService) {}

  @Get()
  list(@Query(new ZodPipe(extraListSchema)) q: z.output<typeof extraListSchema>) {
    return this.extras.adminList(q.status, q.page);
  }

  @Roles('ADMIN')
  @Post(':id/pay')
  @HttpCode(200)
  @ApiZodBody(extraPaySchema)
  pay(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(extraPaySchema)) body: z.output<typeof extraPaySchema>) {
    return this.extras.pay(u.id, id, body);
  }

  @Roles('ADMIN')
  @Post(':id/cancel')
  @HttpCode(200)
  @ApiZodBody(extraCancelSchema)
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(extraCancelSchema)) body: z.output<typeof extraCancelSchema>) {
    return this.extras.adminCancel(u.id, id, body.reason);
  }
}
