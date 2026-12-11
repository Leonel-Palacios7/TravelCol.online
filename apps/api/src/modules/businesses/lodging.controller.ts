import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  calendarQuerySchema, calendarUpdateSchema, lodgingBookingCreateSchema, lodgingCancelSchema, lodgingPayoutSchema, lodgingPolicySchema, lodgingRefundSchema, promoSetSchema, roomCreateSchema, roomUpdateSchema, staySearchSchema,
} from '@travelcol/contracts';
import { AuthUser, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../../common/zod';
import { LodgingService } from './lodging.service';
import { RequiereModulo } from '../../common/modulos';

const uuid = new ParseUUIDPipe();

@ApiTags('Hospedaje')
@RequiereModulo('hospedaje')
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
  @ApiOperation({ summary: 'Cancela una reserva propia; si está pagada aplica la política del hotel' })
  @ApiZodBody(lodgingCancelSchema)
  cancel(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(lodgingCancelSchema)) b: z.output<typeof lodgingCancelSchema>) {
    return this.lodging.cancelMine(u.id, id, b.reason);
  }

  @Get('me/businesses/:id/lodging-policy')
  policy(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.lodging.ownerPolicy(u.id, id);
  }

  @Put('me/businesses/:id/lodging-policy')
  @ApiZodBody(lodgingPolicySchema)
  setPolicy(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(lodgingPolicySchema)) b: z.output<typeof lodgingPolicySchema>) {
    return this.lodging.setPolicy(u.id, id, b.policy);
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

  @Put('me/businesses/:id/rooms/:roomId/promo')
  @ApiOperation({ summary: 'Crea o cambia la oferta (% y fecha de fin) de una habitación' })
  @ApiZodBody(promoSetSchema)
  setRoomPromo(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @Body(new ZodPipe(promoSetSchema)) b: z.output<typeof promoSetSchema>) {
    return this.lodging.setRoomPromo(u.id, id, roomId, b);
  }

  @Delete('me/businesses/:id/rooms/:roomId/promo')
  @ApiOperation({ summary: 'Termina la oferta de una habitación' })
  clearRoomPromo(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string) {
    return this.lodging.setRoomPromo(u.id, id, roomId, null);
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

/** Liquidaciones a hoteles: lo retenido menos la comisión (8 %) y el costo real de Wompi. */
@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin/lodging-bookings')
export class AdminLodgingController {
  constructor(private readonly lodging: LodgingService) {}

  @Get()
  list(@Query('payout') payout?: string, @Query('refund') refund?: string) {
    return this.lodging.adminBookings(
      payout === 'PENDING' || payout === 'PAID' ? payout : undefined,
      refund === 'REQUESTED' || refund === 'EXECUTED' ? refund : undefined,
    );
  }

  @Roles('ADMIN')
  @Post(':id/refund')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra el reembolso hecho en Wompi al huésped que canceló' })
  @ApiZodBody(lodgingRefundSchema)
  refund(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(lodgingRefundSchema)) b: z.output<typeof lodgingRefundSchema>) {
    return this.lodging.registerRefund(u.id, id, b.reference);
  }

  @Roles('ADMIN')
  @Post(':id/payout')
  @HttpCode(200)
  @ApiZodBody(lodgingPayoutSchema)
  payout(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(lodgingPayoutSchema)) b: z.output<typeof lodgingPayoutSchema>) {
    return this.lodging.registerPayout(u.id, id, b);
  }
}
