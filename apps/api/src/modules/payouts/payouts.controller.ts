import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { payoutAccountReviewSchema, payoutAccountSchema, type PayoutAccountInput } from '@travelcol/contracts';
import { AuthUser, CurrentUser, Public, Roles, SkipCsrf } from '../../common/auth.decorators';
import { ZodPipe } from '../../common/zod';
import { PayoutsService } from './payouts.service';
import type { WompiPayoutEvent } from './wompi-payouts.client';

const uuid = new ParseUUIDPipe();
const accountsQuery = z.object({ status: z.enum(['PENDING_REVIEW', 'VERIFIED', 'REJECTED']).optional() }).strict();
const payoutsQuery = z.object({ status: z.enum(['SCHEDULED', 'SENT', 'PAID', 'FAILED', 'CANCELLED']).optional() }).strict();
const manualSchema = z.object({ reference: z.string().trim().min(3).max(100) }).strict();

@ApiTags('Pago a terceros')
@Controller()
export class PayoutsController {
  constructor(private readonly payouts: PayoutsService) {}

  @Get('payouts/banks')
  @ApiOperation({ summary: 'Bancos y billeteras donde se puede recibir' })
  banks() {
    return this.payouts.banks();
  }

  // ---- Proveedor de experiencias
  @Roles('PROVIDER')
  @Get('providers/me/payout-account')
  providerAccount(@CurrentUser() u: AuthUser) {
    return this.payouts.myAccount({ kind: 'provider', userId: u.id });
  }

  @Roles('PROVIDER')
  @Put('providers/me/payout-account')
  @ApiOperation({ summary: 'Registra o cambia la cuenta donde el proveedor recibe sus ventas (vuelve a revisión)' })
  saveProviderAccount(@CurrentUser() u: AuthUser, @Body(new ZodPipe(payoutAccountSchema)) b: PayoutAccountInput) {
    return this.payouts.saveAccount({ kind: 'provider', userId: u.id }, b);
  }

  // ---- Dueño de negocio
  @Get('me/businesses/:id/payout-account')
  businessAccount(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payouts.myAccount({ kind: 'business', userId: u.id, businessId: id });
  }

  @Put('me/businesses/:id/payout-account')
  @ApiOperation({ summary: 'Registra o cambia la cuenta donde el negocio recibe sus ventas (vuelve a revisión)' })
  saveBusinessAccount(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(payoutAccountSchema)) b: PayoutAccountInput) {
    return this.payouts.saveAccount({ kind: 'business', userId: u.id, businessId: id }, b);
  }

  // ---- Administración
  @Roles('ADMIN', 'SUPPORT')
  @Get('admin/payout-accounts')
  adminAccounts(@Query(new ZodPipe(accountsQuery)) q: z.output<typeof accountsQuery>) {
    return this.payouts.adminAccounts(q.status);
  }

  @Roles('ADMIN')
  @Post('admin/payout-accounts/:id/review')
  @HttpCode(200)
  review(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(payoutAccountReviewSchema)) b: z.output<typeof payoutAccountReviewSchema>) {
    return this.payouts.reviewAccount(u.id, id, b.decision, b.notes);
  }

  @Roles('ADMIN', 'SUPPORT')
  @Get('admin/payouts')
  adminPayouts(@Query(new ZodPipe(payoutsQuery)) q: z.output<typeof payoutsQuery>) {
    return this.payouts.adminPayouts(q.status);
  }

  @Roles('ADMIN')
  @Post('admin/payouts/:id/retry')
  @HttpCode(200)
  retry(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payouts.retry(u.id, id);
  }

  @Roles('ADMIN')
  @Post('admin/payouts/:id/manual')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra una transferencia hecha por fuera de Wompi (PAYOUTS_DRIVER=disabled)' })
  manual(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(manualSchema)) b: z.output<typeof manualSchema>) {
    return this.payouts.markPaidManually(u.id, id, b.reference);
  }

  // ---- Eventos firmados de Wompi Pagos a terceros
  @Public()
  @SkipCsrf()
  @SkipThrottle()
  @Post('webhooks/wompi-payouts')
  @HttpCode(200)
  event(@Body() body: WompiPayoutEvent, @Headers('x-event-checksum') checksum?: string) {
    return this.payouts.onEvent(body, checksum);
  }
}
