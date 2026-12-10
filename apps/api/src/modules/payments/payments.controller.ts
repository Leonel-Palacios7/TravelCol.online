import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { z } from 'zod';
import { AppRequest, AuthUser, CurrentUser, Public, SkipCsrf } from '../../common/auth.decorators';
import { ZodPipe } from '../../common/zod';
import { PaymentsService } from './payments.service';
import { PaypalService } from './paypal.service';
import { Idempotent } from '../../common/idempotency';
import { simulatedPaymentSchema, WompiSimulatorService, type SimulatedPaymentInput } from './wompi-simulator';
import { RequiereModulo } from '../../common/modulos';

const uuid = new ParseUUIDPipe();
const paypalOrderSchema = z.object({ tipo: z.enum(['experiencia', 'hospedaje']), reservaId: z.uuid() }).strict();
const paypalCaptureSchema = z.object({ orderId: z.string().regex(/^[A-Z0-9]{5,40}$/) }).strict();
const syncQuery = z.object({ transactionId: z.string().regex(/^[A-Za-z0-9-]{3,64}$/) }).strict();

@ApiTags('Pagos')
@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly paypal: PaypalService,
    private readonly simulator: WompiSimulatorService,
  ) {}

  /** Pasarela simulada (solo desarrollo, WOMPI_SIMULATOR=true sin llaves). En otro caso responde 404. */
  @Post('payments/simulador')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  simulate(@Body(new ZodPipe(simulatedPaymentSchema)) b: SimulatedPaymentInput) {
    return this.simulator.pay(b);
  }

  @RequiereModulo('paypal')
  @Post('payments/paypal/orders')
  @Idempotent()
  @ApiOperation({ summary: 'Crea una orden de PayPal (USD) para una reserva de experiencia u hospedaje' })
  paypalOrder(@CurrentUser() u: AuthUser, @Body(new ZodPipe(paypalOrderSchema)) b: z.output<typeof paypalOrderSchema>) {
    return this.paypal.createOrder(u, b.tipo, b.reservaId);
  }

  @RequiereModulo('paypal')
  @Post('payments/paypal/capture')
  @HttpCode(200)
  @ApiOperation({ summary: 'Captura la orden aprobada en PayPal y confirma la reserva' })
  paypalCapture(@CurrentUser() u: AuthUser, @Body(new ZodPipe(paypalCaptureSchema)) b: z.output<typeof paypalCaptureSchema>) {
    return this.paypal.capture(u, b.orderId);
  }

  /** Eventos de PayPal: se verifican con la API de PayPal antes de aplicar nada. */
  @Public()
  @SkipCsrf()
  @SkipThrottle()
  @Post('webhooks/paypal')
  @ApiOperation({ summary: 'Webhook de PayPal (PAYMENT.CAPTURE.*)' })
  async paypalWebhook(@Req() req: AppRequest, @Headers() headers: Record<string, string | undefined>, @Res() res: Response) {
    const { status, outcome } = await this.paypal.webhook(headers, req.body);
    res.status(status).json({ received: true, outcome });
  }

  @RequiereModulo('experiencias')
  @Post('bookings/:id/checkout')
  @Idempotent()
  @ApiOperation({ summary: 'Crea un intento de pago Wompi (referencia única + firma de integridad)' })
  checkout(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payments.checkout(u.id, id);
  }

  @Get('payments/:id')
  get(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.payments.getForUser(u, id);
  }

  @Post('payments/:id/sync')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reconciliación: consulta la transacción en Wompi desde el backend' })
  sync(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Query(new ZodPipe(syncQuery)) q: { transactionId: string }) {
    return this.payments.syncFromProvider(u, id, q.transactionId);
  }

  /** Endpoint de eventos de Wompi. Autenticado por checksum (no por sesión ni CSRF). */
  @Public()
  @SkipCsrf()
  @SkipThrottle()
  @Post('webhooks/wompi')
  @ApiOperation({ summary: 'Webhook de eventos de Wompi (transaction.updated)' })
  async webhook(
    @Req() req: AppRequest,
    @Headers('x-event-checksum') checksum: string | undefined,
    @Res() res: Response,
  ) {
    const { outcome, status } = await this.payments.handleWebhook(req.body, checksum);
    res.status(status).json({ received: true, outcome });
  }

  @ApiExcludeEndpoint()
  @Get('webhooks/wompi')
  @Public()
  ping() {
    return { ok: true };
  }
}
