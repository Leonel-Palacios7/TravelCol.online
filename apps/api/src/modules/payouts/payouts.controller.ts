import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { disbursementManualSchema, payoutAccountReviewSchema, payoutAccountSchema } from '@travelcol/contracts';
import { AuthUser, CurrentUser, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { PayoutsService } from './payouts.service';

const uuid = new ParseUUIDPipe();
const accountsQuery = z.object({ status: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional() }).strict();
const listQuery = z.object({ status: z.enum(['WAITING_ACCOUNT', 'QUEUED', 'SENT', 'PAID', 'FAILED', 'MANUAL', 'CANCELLED']).optional() }).strict();

@ApiTags('Pagos a proveedores')
@Controller()
export class PayoutsController {
  constructor(private readonly payouts: PayoutsService) {}

  // ---------------------------------------------------------------- Proveedor de experiencias
  @Roles('PROVIDER')
  @Get('providers/me/payout-account')
  providerAccount(@CurrentUser() u: AuthUser) {
    return this.payouts.myAccount(u.id, 'provider');
  }

  @Roles('PROVIDER')
  @Put('providers/me/payout-account')
  @ApiOperation({ summary: 'Registra o cambia la cuenta donde el proveedor recibe sus pagos (queda en verificación)' })
  @ApiZodBody(payoutAccountSchema)
  saveProviderAccount(@CurrentUser() u: AuthUser, @Body(new ZodPipe(payoutAccountSchema)) b: z.output<typeof payoutAccountSchema>) {
    return this.payouts.saveAccount(u.id, 'provider', b);
  }

  // ---------------------------------------------------------------- Dueño de negocio
  @Get('me/businesses/:id/payout-account')
  businessAccount(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payouts.myAccount(u.id, { businessId: id });
  }

  @Put('me/businesses/:id/payout-account')
  @ApiZodBody(payoutAccountSchema)
  saveBusinessAccount(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(payoutAccountSchema)) b: z.output<typeof payoutAccountSchema>) {
    return this.payouts.saveAccount(u.id, { businessId: id }, b);
  }

  // ---------------------------------------------------------------- Administración
  @Roles('ADMIN')
  @Get('admin/payout-accounts')
  accounts(@Query(new ZodPipe(accountsQuery)) q: z.output<typeof accountsQuery>) {
    return this.payouts.adminAccounts(q.status);
  }

  @Roles('ADMIN')
  @Post('admin/payout-accounts/:id/reveal')
  @HttpCode(200)
  reveal(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payouts.revealAccount(u, id);
  }

  @Roles('ADMIN')
  @Post('admin/payout-accounts/:id/review')
  @HttpCode(200)
  @ApiZodBody(payoutAccountReviewSchema)
  review(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(payoutAccountReviewSchema)) b: z.output<typeof payoutAccountReviewSchema>) {
    return this.payouts.reviewAccount(u, id, b);
  }

  @Roles('ADMIN')
  @Get('admin/disbursements')
  list(@Query(new ZodPipe(listQuery)) q: z.output<typeof listQuery>) {
    return this.payouts.adminList(q.status);
  }

  @Roles('ADMIN')
  @Post('admin/disbursements/:id/paid')
  @HttpCode(200)
  @ApiZodBody(disbursementManualSchema)
  markPaid(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(disbursementManualSchema)) b: z.output<typeof disbursementManualSchema>) {
    return this.payouts.adminMarkPaid(u, id, b.reference);
  }

  @Roles('ADMIN')
  @Post('admin/disbursements/:id/retry')
  @HttpCode(200)
  retry(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payouts.adminRetry(u, id);
  }
}
