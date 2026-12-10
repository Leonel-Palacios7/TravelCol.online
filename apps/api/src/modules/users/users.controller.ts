import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AvatarService } from './avatar.service';
import { z } from 'zod';
import { paginationSchema, updateProfileSchema } from '@travelcol/contracts';
import { AppRequest, AuthUser, CurrentUser } from '../../common/auth.decorators';
import { hashIp } from '../../common/crypto';
import { idiomaDeCookies } from '../../common/i18n-en';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { AuthService } from '../auth/auth.service';
import { UsersService } from './users.service';

const uuid = new ParseUUIDPipe();
const acceptLegalSchema = z.object({ documentIds: z.array(z.uuid()).min(1).max(5) }).strict();

@ApiTags('Usuario')
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly avatar: AvatarService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  me(@CurrentUser() u: AuthUser) {
    return this.auth.me(u.id);
  }

  @Patch()
  @ApiZodBody(updateProfileSchema)
  update(@CurrentUser() u: AuthUser, @Body(new ZodPipe(updateProfileSchema)) body: z.output<typeof updateProfileSchema>) {
    return this.users.update(u.id, body);
  }

  @Put('avatar')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube o cambia la foto de perfil (JPG, PNG o WebP, máx. 5 MB; se recorta cuadrada y sin EXIF)' })
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  uploadAvatar(@CurrentUser() u: AuthUser, @UploadedFile() file: Express.Multer.File | undefined) {
    return this.avatar.upload(u.id, file);
  }

  @Delete('avatar')
  @ApiOperation({ summary: 'Quita la foto de perfil' })
  removeAvatar(@CurrentUser() u: AuthUser) {
    return this.avatar.remove(u.id);
  }

  @Get('legal')
  @ApiOperation({ summary: 'Términos y Privacidad vigentes que el usuario aún no ha aceptado' })
  legal(@CurrentUser() u: AuthUser) {
    return this.users.legalPending(u.id);
  }

  @Post('legal/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Acepta la versión vigente de Términos y/o Privacidad (Ley 527 de 1999)' })
  @ApiZodBody(acceptLegalSchema)
  acceptLegal(@CurrentUser() u: AuthUser, @Req() req: AppRequest, @Body(new ZodPipe(acceptLegalSchema)) body: z.output<typeof acceptLegalSchema>) {
    return this.users.acceptLegal(u.id, body.documentIds, hashIp(req.ip));
  }

  @Get('favorites')
  favorites(@CurrentUser() u: AuthUser) {
    return this.users.favorites(u.id);
  }

  @Put('favorites/:serviceId')
  addFavorite(@CurrentUser() u: AuthUser, @Param('serviceId', uuid) serviceId: string) {
    return this.users.addFavorite(u.id, serviceId);
  }

  @Delete('favorites/:serviceId')
  removeFavorite(@CurrentUser() u: AuthUser, @Param('serviceId', uuid) serviceId: string) {
    return this.users.removeFavorite(u.id, serviceId);
  }

  @Get('notifications')
  notifications(@CurrentUser() u: AuthUser, @Query(new ZodPipe(paginationSchema)) q: z.output<typeof paginationSchema>, @Req() req: AppRequest) {
    return this.users.notifications(u.id, q.page, q.pageSize, idiomaDeCookies(req.cookies as Record<string, unknown> | undefined));
  }

  @Post('notifications/read-all')
  @HttpCode(200)
  readAll(@CurrentUser() u: AuthUser) {
    return this.users.readAll(u.id);
  }

  @Get('data-export')
  @ApiOperation({ summary: 'Derecho de acceso (Ley 1581): exporta los datos personales del titular' })
  export(@CurrentUser() u: AuthUser) {
    return this.users.exportData(u.id);
  }

  @Post('deletion-request')
  @ApiOperation({ summary: 'Solicitud de supresión de datos: crea un radicado para gestión controlada' })
  deletion(@CurrentUser() u: AuthUser) {
    return this.users.requestDeletion(u.id);
  }
}
