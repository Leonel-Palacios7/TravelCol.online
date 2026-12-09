import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import {
  adminReportListSchema, adminVerificationListSchema, conversationBlockSchema, conversationListSchema, messageCreateSchema,
  reportCreateSchema, reportResolveSchema, verificationReviewSchema, verificationUploadSchema,
} from '@travelcol/contracts';
import { AuthUser, CurrentUser, Roles } from '../../common/auth.decorators';
import { ApiZodBody, ApiZodQuery, ZodPipe } from '../../common/zod';
import { env } from '../../config/env';
import { TrustService } from './trust.service';

const uuid = new ParseUUIDPipe();
const revokeSchema = z.object({ reason: z.string().trim().min(5).max(500) }).strict();
/** Límite de envío de mensajes: generoso para conversar, corto para frenar ráfagas automáticas. */
const MESSAGE_THROTTLE = { default: { limit: 30, ttl: 60_000 } };

function sendPrivateFile(res: Response, doc: { mimeType: string }, data: Buffer) {
  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', 'attachment');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.send(data);
}

@ApiTags('Mensajes y confianza')
@Controller()
export class TrustController {
  constructor(private readonly trust: TrustService) {}

  // ---------------------------------------------------------------- Mensajes
  @Post('businesses/:id/messages')
  @Throttle(MESSAGE_THROTTLE)
  @ApiOperation({ summary: 'Escribe a un negocio publicado (abre la conversación si no existe)' })
  @ApiZodBody(messageCreateSchema)
  messageBusiness(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(messageCreateSchema)) b: z.output<typeof messageCreateSchema>) {
    return this.trust.messageBusiness(u, id, b.body);
  }

  @Get('businesses/:id/conversation')
  @ApiOperation({ summary: 'Conversación existente del usuario con el negocio (id o null)' })
  conversationWith(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.trust.conversationWith(u.id, id);
  }

  @Get('me/conversations')
  @ApiZodQuery(conversationListSchema)
  conversations(@CurrentUser() u: AuthUser, @Query(new ZodPipe(conversationListSchema)) q: z.output<typeof conversationListSchema>) {
    return this.trust.conversations(u.id, q.como, q.page);
  }

  @Get('me/conversations/unread-count')
  unread(@CurrentUser() u: AuthUser) {
    return this.trust.unreadCount(u.id);
  }

  @Get('me/conversations/:id')
  conversation(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.trust.conversation(u.id, id);
  }

  @Post('me/conversations/:id/messages')
  @Throttle(MESSAGE_THROTTLE)
  @ApiZodBody(messageCreateSchema)
  reply(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(messageCreateSchema)) b: z.output<typeof messageCreateSchema>) {
    return this.trust.send(u, id, b.body);
  }

  @Put('me/conversations/:id/block')
  @ApiOperation({ summary: 'El dueño bloquea o desbloquea al viajero de esta conversación' })
  @ApiZodBody(conversationBlockSchema)
  block(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(conversationBlockSchema)) b: z.output<typeof conversationBlockSchema>) {
    return this.trust.setBlocked(u, id, b.blocked);
  }

  // ---------------------------------------------------------------- Reportes
  @Post('businesses/:id/reports')
  // Mismo límite estricto que el inicio de sesión.
  @Throttle({ default: { limit: env().AUTH_THROTTLE_LIMIT, ttl: env().THROTTLE_TTL_MS } })
  @ApiOperation({ summary: 'Reporta un negocio (datos falsos, estafa, trato inapropiado…)' })
  @ApiZodBody(reportCreateSchema)
  report(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(reportCreateSchema)) b: z.output<typeof reportCreateSchema>) {
    return this.trust.report(u, id, b);
  }

  // ----------------------------------------------- Verificación (dueño)
  @Get('me/businesses/:id/verification')
  myVerification(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string) {
    return this.trust.myVerification(u.id, id);
  }

  @Post('me/businesses/:id/verification')
  @Throttle({ default: { limit: env().AUTH_THROTTLE_LIMIT, ttl: env().THROTTLE_TTL_MS } })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube RUT, Cámara de Comercio o RNT (solo PDF, máx. 10 MB) para verificar el negocio' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024, files: 1 } }))
  upload(
    @CurrentUser() u: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(verificationUploadSchema)) b: z.output<typeof verificationUploadSchema>,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.trust.uploadVerificationDoc(u.id, id, b.type, file);
  }

  @Get('me/businesses/:id/verification/:docId/file')
  async myDocFile(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Param('docId', uuid) docId: string, @Res() res: Response) {
    const { doc, data } = await this.trust.ownerDocFile(u.id, id, docId);
    sendPrivateFile(res, doc, data);
  }
}

@ApiTags('Administración: confianza')
@Roles('ADMIN', 'SUPPORT')
@Controller('admin')
export class AdminTrustController {
  constructor(private readonly trust: TrustService) {}

  @Get('business-verifications')
  @ApiZodQuery(adminVerificationListSchema)
  verifications(@Query(new ZodPipe(adminVerificationListSchema)) q: z.output<typeof adminVerificationListSchema>) {
    return this.trust.adminVerifications(q);
  }

  @Get('business-verifications/:id/file')
  async file(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Res() res: Response) {
    const { doc, data } = await this.trust.adminDocFile(u, id);
    sendPrivateFile(res, doc, data);
  }

  @Patch('business-verifications/:id')
  @ApiZodBody(verificationReviewSchema)
  review(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(verificationReviewSchema)) b: z.output<typeof verificationReviewSchema>) {
    return this.trust.reviewVerification(u, id, b);
  }

  @Roles('ADMIN')
  @Post('businesses/:id/verification/revoke')
  @HttpCode(200)
  @ApiZodBody(revokeSchema)
  revoke(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(revokeSchema)) b: z.output<typeof revokeSchema>) {
    return this.trust.revokeVerification(u, id, b.reason);
  }

  @Get('business-reports')
  @ApiZodQuery(adminReportListSchema)
  reports(@Query(new ZodPipe(adminReportListSchema)) q: z.output<typeof adminReportListSchema>) {
    return this.trust.adminReports(q);
  }

  @Patch('business-reports/:id')
  @ApiZodBody(reportResolveSchema)
  resolve(@CurrentUser() u: AuthUser, @Param('id', uuid) id: string, @Body(new ZodPipe(reportResolveSchema)) b: z.output<typeof reportResolveSchema>) {
    return this.trust.resolveReport(u, id, b);
  }
}
