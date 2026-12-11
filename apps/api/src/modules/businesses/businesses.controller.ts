import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, UploadedFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  adminBusinessListSchema, adminBusinessReviewSchema, adminBusinessStatusSchema, adminInvoiceListSchema, businessCreateSchema,
  businessSearchSchema, businessUpdateSchema, invoicePaySchema, invoiceVoidSchema, businessMapSchema, businessReviewCreateSchema,
  adminBusinessReviewListSchema, reviewModerationSchema, monthAdjustSchema,
} from '@travelcol/contracts';
import { BusinessLogoService } from './business-logo.service';
import { BusinessMediaService, MAX_UPLOAD_PER_REQUEST } from './business-media.service';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../../common/zod';
import { env } from '../../config/env';
import { BusinessesService } from './businesses.service';
import { BusinessStatsService, STAT_KINDS } from './business-stats.service';
import { BusinessDiscoveryService, MAX_REVIEW_PHOTOS } from './business-discovery.service';

const uuid = new ParseUUIDPipe();
const trackSchema = z.object({ kind: z.enum(STAT_KINDS) }).strict();
const reviewPageSchema = z.object({ page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(30).default(10) }).strict();

/** Directorio público: solo negocios al día con su suscripción (estado ACTIVE). */
@ApiTags('Directorio de negocios')
@Public()
@Controller()
export class BusinessesController {
  constructor(
    private readonly businesses: BusinessesService,
    private readonly discovery: BusinessDiscoveryService,
    private readonly stats: BusinessStatsService,
  ) {}

  @Post('businesses/:slug/track')
  @HttpCode(200)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Cuenta una visita o un clic (WhatsApp, llamada, Cómo llegar, sitio web) en la ficha. Sin datos personales.' })
  @ApiZodBody(trackSchema)
  track(@Param('slug') slug: string, @Body(new ZodPipe(trackSchema)) body: z.output<typeof trackSchema>) {
    return this.stats.track(slug, body.kind);
  }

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

  @Get('businesses/map')
  @ApiOperation({ summary: 'Ubicaciones de negocios publicados para el mapa (por municipio y categoría)' })
  @ApiZodQuery(businessMapSchema)
  map(@Query(new ZodPipe(businessMapSchema)) q: z.output<typeof businessMapSchema>) {
    return this.discovery.mapPins(q);
  }

  @Get('businesses/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.businesses.bySlug(slug);
  }

  @Get('businesses/:slug/reviews')
  reviews(@Param('slug') slug: string, @Query(new ZodPipe(reviewPageSchema)) q: z.output<typeof reviewPageSchema>) {
    return this.discovery.reviews(slug, q.page, q.pageSize);
  }
}

/** Reseñas con fotos y favoritos de negocios: requieren sesión. */
@ApiTags('Directorio de negocios')
@Controller()
export class BusinessCommunityController {
  constructor(private readonly discovery: BusinessDiscoveryService) {}

  @Post('businesses/:id/reviews')
  // Mismo límite estricto que el inicio de sesión: frena el spam de reseñas.
  @Throttle({ default: { limit: env().AUTH_THROTTLE_LIMIT, ttl: env().THROTTLE_TTL_MS } })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Publica una reseña (1–5 estrellas) con hasta 3 fotos JPG, PNG o WebP de máximo 5 MB' })
  @UseInterceptors(FilesInterceptor('photos', MAX_REVIEW_PHOTOS, { limits: { fileSize: 5 * 1024 * 1024, files: MAX_REVIEW_PHOTOS } }))
  createReview(
    @CurrentUser() u: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(businessReviewCreateSchema)) b: z.output<typeof businessReviewCreateSchema>,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ) {
    return this.discovery.createReview(u, id, b, Array.isArray(files) ? files : []);
  }

  /** Pública: dice si hay sesión y qué negocios guardó, sin generar un 401 en cada visita anónima. */
  @Public()
  @Get('business-favorites/state')
  favoriteState(@CurrentUser() u: AuthUser | undefined) {
    return u ? this.discovery.favoriteIds(u.id).then((ids) => ({ authenticated: true, ids })) : { authenticated: false, ids: [] };
  }

  @Get('me/business-favorites')
  favorites(@CurrentUser() u: AuthUser) {
    return this.discovery.favorites(u.id);
  }

  @Put('me/business-favorites/:businessId')
  addFavorite(@CurrentUser() u: AuthUser, @Param('businessId', uuid) businessId: string) {
    return this.discovery.addFavorite(u.id, businessId);
  }

  @Delete('me/business-favorites/:businessId')
  removeFavorite(@CurrentUser() u: AuthUser, @Param('businessId', uuid) businessId: string) {
    return this.discovery.removeFavorite(u.id, businessId);
  }
}

/** Negocios del usuario autenticado (cualquier rol puede registrar su negocio). */
@ApiTags('Directorio de negocios')
@Controller('me/businesses')
export class MyBusinessesController {
  constructor(
    private readonly businesses: BusinessesService,
    private readonly media: BusinessMediaService,
    private readonly stats: BusinessStatsService,
    private readonly logo: BusinessLogoService,
  ) {}

  @Get(':id/logo')
  @ApiOperation({ summary: 'Logo propio del negocio y si su plan lo muestra (Premium)' })
  getLogo(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.logo.get(u.id, id);
  }

  @Put(':id/logo')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube o reemplaza el logo (JPG, PNG o WebP, máx. 2 MB; plan Premium)' })
  @UseInterceptors(FileInterceptor('logo', { limits: { fileSize: 2 * 1024 * 1024, files: 1 } }))
  uploadLogo(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @UploadedFile() file: Express.Multer.File | undefined) {
    return this.logo.upload(u.id, id, file);
  }

  @Delete(':id/logo')
  removeLogo(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.logo.remove(u.id, id);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Visitas, clics, reservas, ingresos y favoritos de los últimos 7, 30 o 90 días (planes Destacado y Premium)' })
  statsFor(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Query('dias') dias?: string) {
    const periodo = dias === '7' ? 7 : dias === '90' ? 90 : 30;
    return this.stats.forOwner(u.id, id, periodo);
  }

  @Get(':id/domain')
  @ApiOperation({ summary: 'Negocio en línea: registro TXT que demuestra que el dominio es suyo' })
  domain(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.businesses.domainStatus(u, id);
  }

  @Post(':id/domain/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Consulta el DNS del dominio y, si encuentra el registro TXT, lo marca como verificado' })
  verifyDomain(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.businesses.verifyDomain(u, id);
  }

  @Get(':id/media')
  listMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.media.list(u.id, id);
  }

  @Post(':id/media')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube fotos del negocio (JPG, PNG o WebP, máx. 5 MB c/u; se borran datos EXIF/GPS)' })
  @UseInterceptors(FilesInterceptor('photos', MAX_UPLOAD_PER_REQUEST, { limits: { fileSize: 5 * 1024 * 1024, files: MAX_UPLOAD_PER_REQUEST } }))
  uploadMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @UploadedFiles() files: Express.Multer.File[] | undefined, @Body() body: { alt?: unknown }) {
    return this.media.upload(u.id, id, files ?? [], typeof body?.alt === 'string' ? body.alt.trim() : undefined);
  }

  @Delete(':id/media/:mediaId')
  removeMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('mediaId', uuid) mediaId: string) {
    return this.media.remove(u.id, id, mediaId);
  }

  @Put(':id/media/:mediaId/cover')
  coverMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('mediaId', uuid) mediaId: string) {
    return this.media.makeCover(u.id, id, mediaId);
  }

  @Get(':id/rooms/:roomId/media')
  listRoomMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string) {
    return this.media.listRoom(u.id, id, roomId);
  }

  @Post(':id/rooms/:roomId/media')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('photos', MAX_UPLOAD_PER_REQUEST, { limits: { fileSize: 5 * 1024 * 1024, files: MAX_UPLOAD_PER_REQUEST } }))
  uploadRoomMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @UploadedFiles() files: Express.Multer.File[] | undefined) {
    return this.media.uploadRoom(u.id, id, roomId, files ?? []);
  }

  @Delete(':id/rooms/:roomId/media/:mediaId')
  removeRoomMedia(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('roomId', uuid) roomId: string, @Param('mediaId', uuid) mediaId: string) {
    return this.media.removeRoom(u.id, id, roomId, mediaId);
  }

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
  constructor(
    private readonly businesses: BusinessesService,
    private readonly discovery: BusinessDiscoveryService,
  ) {}

  @Get('business-reviews')
  reviews(@Query(new ZodPipe(adminBusinessReviewListSchema)) q: z.output<typeof adminBusinessReviewListSchema>) {
    return this.discovery.adminReviews(q);
  }

  @Patch('business-reviews/:id')
  @ApiZodBody(reviewModerationSchema)
  moderate(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(reviewModerationSchema)) b: z.output<typeof reviewModerationSchema>) {
    return this.discovery.moderate(u.id, id, b.status, b.reason);
  }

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

  @Get('businesses/:id/months')
  monthHistory(@Param('id', uuid) id: string) {
    return this.businesses.monthAdjustments(id);
  }

  @Roles('ADMIN')
  @Post('businesses/:id/months')
  @HttpCode(200)
  @ApiOperation({ summary: 'Suma (positivo) o resta (negativo) meses pagados de un negocio, con motivo' })
  @ApiZodBody(monthAdjustSchema)
  adjustMonths(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(monthAdjustSchema)) b: z.output<typeof monthAdjustSchema>) {
    return this.businesses.adjustMonths(u, id, b);
  }

  @Roles('ADMIN')
  @Post('businesses/billing/run')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ejecuta ya la facturación: emite cuotas, marca vencidas y desactiva morosos' })
  run() {
    return this.businesses.runBilling();
  }
}
