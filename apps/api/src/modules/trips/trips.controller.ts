import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { tripCreateSchema, tripItemCreateSchema, tripItemUpdateSchema, tripUpdateSchema } from '@travelcol/contracts';
import { CurrentUser, type AuthUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { TripsService } from './trips.service';

@ApiTags('Planificador de viaje')
@Controller('me/trips')
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get()
  @ApiOperation({ summary: 'Mis planes de viaje' })
  list(@CurrentUser() u: AuthUser) {
    return this.trips.list(u.id);
  }

  @Throttle({ default: { limit: 30, ttl: 3_600_000 } })
  @Post()
  @ApiZodBody(tripCreateSchema)
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(tripCreateSchema)) body: z.output<typeof tripCreateSchema>) {
    return this.trips.create(u.id, body);
  }

  @Get(':id')
  get(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.trips.get(u.id, id);
  }

  @Patch(':id')
  @ApiZodBody(tripUpdateSchema)
  update(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(tripUpdateSchema)) body: z.output<typeof tripUpdateSchema>) {
    return this.trips.update(u.id, id, body);
  }

  @Delete(':id')
  @HttpCode(200)
  remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.trips.remove(u.id, id);
  }

  @Post(':id/items')
  @ApiZodBody(tripItemCreateSchema)
  addItem(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(tripItemCreateSchema)) body: z.output<typeof tripItemCreateSchema>) {
    return this.trips.addItem(u.id, id, body);
  }

  @Patch(':id/items/:itemId')
  @ApiZodBody(tripItemUpdateSchema)
  updateItem(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body(new ZodPipe(tripItemUpdateSchema)) body: z.output<typeof tripItemUpdateSchema>,
  ) {
    return this.trips.updateItem(u.id, id, itemId, body);
  }

  @Delete(':id/items/:itemId')
  @HttpCode(200)
  removeItem(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string) {
    return this.trips.removeItem(u.id, id, itemId);
  }
}
