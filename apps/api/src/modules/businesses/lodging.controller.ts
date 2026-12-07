import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  calendarQuerySchema, calendarUpdateSchema, lodgingBookingCreateSchema, lodgingPayoutSchema, roomCreateSchema, roomUpdateSchema, staySearchSchema,
} from '@travelcol/contracts';
import { AuthUser, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../../common/zod';
import { LodgingService } from './lodging.service';

const uuid = new ParseUUIDPipe();

@ApiTags('Hospedaje')
@Controller()
export class LodgingController {
  constructor(private readonly lodging: LodgingService) {}

  // ---------------------------------------------------------------- Público
  @Public()
  @Get('businesses/:slug/rooms')
  @ApiOperation({ summary: 'Habitaciones de un hospedaje; con checkIn, checkOut y guests cotiza y calcula disponibilidad' })
  rooms(@Param('slug') slug: string, @Query() raw: Record<string, unknown>) {
    if (raw.checkIn === undefined && raw.checkOut === undefined && raw.guests === undefined) return this.lodging.publicRooms(slug);
    const stay = new ZodPipe(staySearchSchema).transform(raw) as z.output<typeof staySearchSchema>;
    return this.lodging.publicRooms(slug, stay);
  }

  // ---------------------------------------------------------------- Huésped
  @Post('lodging-bookings')
  @ApiOperation({ summary: 'Aparta una habitación por noches mientras se paga' })
  @ApiZodBody(lodgingBookingCreateSchema)
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(lodgingBookingCreateSchema)) b: z.output<typeof lodgingBookingCreateSchema>) {
    return this.lodging.createBooking(u, b);
  }

  @Get('me/lodging-bookings')
  mine(@CurrentUser() u: AuthUser) {
    return this.lodging.myBookings(u.id);
  }

  @Post('me/lodging-bookings/:id/checkout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Link de pago Wompi para una reserva apartada (se confirma por webhook)' })
  checkout(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.lodging.checkout(u, id);
  }

  @Post('me/lodging-bookings/:id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.lodging.cancelMine(u.id, id);
  }

  // ---------------------------------------------------------------- Dueño del hospedaje
  @Get('me/businesses/:id/rooms')
  ownerRooms(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.lodging.ownerRooms(u.id, id);
  }

  @Post('me/businesses/:id/rooms')
  @ApiZodBody(roomCreateSchema)
  createRoom(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(roomCreateSchema)) b: z.output<typeof roomCreateSchema>) {
    return this.lodging.createRoom(u.id, id, b);
  }

  @Patch('me/businesses/:id/rooms/:roomId')
  @ApiZodBody(roomUpdateSchema)
  updateRoom(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @Body(new ZodPipe(roomUpdateSchema)) b: z.output<typeof roomUpdateSchema>) {
    return this.lodging.updateRoom(u.id, id, roomId, b);
  }

  @Get('me/businesses/:id/rooms/:roomId/calendar')
  @ApiZodQuery(calendarQuerySchema)
  calendar(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @Query(new ZodPipe(calendarQuerySchema)) q: z.output<typeof calendarQuerySchema>) {
    return this.lodging.calendar(u.id, id, roomId, q);
  }

  @Put('me/businesses/:id/rooms/:roomId/calendar')
  @ApiOperation({ summary: 'Precio especial y/o cierre para un rango de noches' })
  @ApiZodBody(calendarUpdateSchema)
  updateCalendar(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @Body(new ZodPipe(calendarUpdateSchema)) b: z.output<typeof calendarUpdateSchema>) {
    return this.lodging.updateCalendar(u.id, id, roomId, b);
  }

  @Get('me/businesses/:id/lodging-bookings')
  ownerBookings(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.lodging.ownerBookings(u.id, id);
  }
}

/** Liquidaciones a hoteles: sin comisión, total menos el costo real de Wompi. */
@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin/lodging-bookings')
export class AdminLodgingController {
  constructor(private readonly lodging: LodgingService) {}

  @Get()
  list(@Query('payout') payout?: string) {
    return this.lodging.adminBookings(payout === 'PENDING' || payout === 'PAID' ? payout : undefined);
  }

  @Roles('ADMIN')
  @Post(':id/payout')
  @HttpCode(200)
  @ApiZodBody(lodgingPayoutSchema)
  payout(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(lodgingPayoutSchema)) b: z.output<typeof lodgingPayoutSchema>) {
    return this.lodging.registerPayout(u.id, id, b);
  }
}
