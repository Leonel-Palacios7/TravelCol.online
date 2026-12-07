import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  adminBusinessListSchema, adminBusinessReviewSchema, adminBusinessStatusSchema, adminInvoiceListSchema, businessCreateSchema,
  businessSearchSchema, businessUpdateSchema, invoicePaySchema, invoiceVoidSchema,
} from '@travelcol/contracts';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../../common/zod';
import { BusinessesService } from './businesses.service';

const uuid = new ParseUUIDPipe();

/** Directorio público: solo negocios al día con su suscripción (estado ACTIVE). */
@ApiTags('Directorio de negocios')
@Public()
@Controller()
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get('business-categories')
  categories() {
    return this.businesses.categories();
  }

  @Get('business-plans')
  @ApiOperation({ summary: 'Planes de suscripción mensual vigentes (precios en COP)' })
  plans() {
    return this.businesses.plans();
  }

  @Get('businesses')
  @ApiOperation({ summary: 'Búsqueda paginada de negocios publicados' })
  @ApiZodQuery(businessSearchSchema)
  search(@Query(new ZodPipe(businessSearchSchema)) q: z.output<typeof businessSearchSchema>) {
    return this.businesses.search(q);
  }

  @Get('businesses/sitemap-entries')
  sitemap() {
    return this.businesses.sitemapEntries();
  }

  @Get('businesses/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.businesses.bySlug(slug);
  }
}

/** Negocios del usuario autenticado (cualquier rol puede registrar su negocio). */
@ApiTags('Directorio de negocios')
@Controller('me/businesses')
export class MyBusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get()
  mine(@CurrentUser() u: AuthUser) {
    return this.businesses.mine(u.id);
  }

  @Post()
  @ApiZodBody(businessCreateSchema)
  create(@CurrentUser() u: AuthUser, @ClientIp() ip: string | undefined, @Body(new ZodPipe(businessCreateSchema)) b: z.output<typeof businessCreateSchema>) {
    return this.businesses.create(u, b, ip);
  }

  @Post('invoices/:invoiceId/checkout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Link de pago Wompi para una cuota pendiente o vencida (el pago se confirma por webhook)' })
  checkout(@CurrentUser() u: AuthUser, @Param('invoiceId', uuid) invoiceId: string) {
    return this.businesses.invoiceCheckout(u, invoiceId);
  }

  @Patch(':id')
  @ApiZodBody(businessUpdateSchema)
  update(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(businessUpdateSchema)) b: z.output<typeof businessUpdateSchema>) {
    return this.businesses.update(u, id, b);
  }
}

/** Gestión del directorio. SUPPORT consulta y revisa; ADMIN además registra pagos y suspende. */
@ApiTags('Administración')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin')
export class AdminBusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get('businesses')
  list(@Query(new ZodPipe(adminBusinessListSchema)) q: z.output<typeof adminBusinessListSchema>) {
    return this.businesses.adminList(q);
  }

  @Post('businesses/:id/review')
  @HttpCode(200)
  @ApiZodBody(adminBusinessReviewSchema)
  review(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(adminBusinessReviewSchema)) b: z.output<typeof adminBusinessReviewSchema>) {
    return this.businesses.review(u, id, b.decision, b.notes);
  }

  @Roles('ADMIN')
  @Patch('businesses/:id/status')
  @ApiZodBody(adminBusinessStatusSchema)
  status(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(adminBusinessStatusSchema)) b: z.output<typeof adminBusinessStatusSchema>) {
    return this.businesses.setStatus(u, id, b.status, b.reason);
  }

  @Get('business-invoices')
  invoices(@Query(new ZodPipe(adminInvoiceListSchema)) q: z.output<typeof adminInvoiceListSchema>) {
    return this.businesses.adminInvoices(q);
  }

  @Roles('ADMIN')
  @Post('business-invoices/:id/pay')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra el pago de una cuota (transferencia, efectivo, enlace Wompi…)' })
  @ApiZodBody(invoicePaySchema)
  pay(@CurrentUser() u: AuthUser, @ClientIp() ip: string | undefined, @Param('id', uuid) id: string, @Body(new ZodPipe(invoicePaySchema)) b: z.output<typeof invoicePaySchema>) {
    return this.businesses.payInvoice(u, id, b, ip);
  }

  @Roles('ADMIN')
  @Post('business-invoices/:id/void')
  @HttpCode(200)
  @ApiZodBody(invoiceVoidSchema)
  void(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(invoiceVoidSchema)) b: z.output<typeof invoiceVoidSchema>) {
    return this.businesses.voidInvoice(u, id, b.reason);
  }

  @Roles('ADMIN')
  @Post('businesses/billing/run')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ejecuta ya la facturación: emite cuotas, marca vencidas y desactiva morosos' })
  run() {
    return this.businesses.runBilling();
  }
}
