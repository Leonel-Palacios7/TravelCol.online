import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { agreementCancelSchema, agreementCreateSchema, agreementReportSchema } from '@travelcol/contracts';
import { CurrentUser, Public, Roles, type AuthUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { ConveniosService } from './convenios.service';

const slugPipe = new ZodPipe(z.string().regex(/^[a-z0-9-]{2,80}$/));
const tokenPipe = new ZodPipe(z.string().regex(/^[A-Za-z0-9_-]{20,64}$/));

@ApiTags('Convenios con alcaldías')
@Controller('convenios')
export class ConveniosController {
  constructor(private readonly convenios: ConveniosService) {}

  @Public()
  @Get('patrocinio/:destination')
  @ApiOperation({ summary: 'Patrocinadores vigentes de la guía de un municipio' })
  patrocinio(@Param('destination', slugPipe) destination: string) {
    return this.convenios.patrocinios(destination);
  }

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get('informe/:token')
  @ApiOperation({ summary: 'Informe privado de visitas de una licencia (cifras agregadas, sin datos personales)' })
  informe(@Param('token', tokenPipe) token: string, @Query(new ZodPipe(agreementReportSchema)) q: z.output<typeof agreementReportSchema>) {
    return this.convenios.informe(token, q.dias);
  }
}

@ApiTags('Administración')
@Roles('ADMIN')
@Controller('admin/convenios')
export class AdminConveniosController {
  constructor(private readonly convenios: ConveniosService) {}

  @Get()
  list() {
    return this.convenios.list();
  }

  @Post()
  @ApiZodBody(agreementCreateSchema)
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(agreementCreateSchema)) body: z.output<typeof agreementCreateSchema>) {
    return this.convenios.create(u.id, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiZodBody(agreementCancelSchema)
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(agreementCancelSchema)) body: z.output<typeof agreementCancelSchema>) {
    return this.convenios.cancel(u.id, id, body.reason);
  }
}
