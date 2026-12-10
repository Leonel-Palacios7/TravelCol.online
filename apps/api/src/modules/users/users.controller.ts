import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { paginationSchema, updateProfileSchema } from '@travelcol/contracts';
import { AppRequest, AuthUser, CurrentUser } from '../../common/auth.decorators';
import { ApiZodBody, ZodPipe } from '../../common/zod';
import { AuthService } from '../auth/auth.service';
import { UsersService } from './users.service';

const uuid = new ParseUUIDPipe();
const acceptLegalSchema = z.object({ documentIds: z.array(z.string().uuid()).min(1).max(5) }).strict();

@ApiTags('Usuario')
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly users: UsersService,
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

  /** Foto de perfil: JPG, PNG o WebP de hasta 5 MB. Se valida por contenido y se limpia de metadatos. */
  @Put('avatar')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube o reemplaza la foto de perfil' })
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  setAvatar(@CurrentUser() u: AuthUser, @UploadedFile() file: Express.Multer.File | undefined) {
    return this.users.setAvatar(u.id, file);
  }

  @Delete('avatar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Quita la foto de perfil' })
  removeAvatar(@CurrentUser() u: AuthUser) {
    return this.users.removeAvatar(u.id);
  }

  @Get('legal-pending')
  @ApiOperation({ summary: 'Versiones vigentes de términos y política de datos que el usuario aún no acepta' })
  legalPending(@CurrentUser() u: AuthUser) {
    return this.users.legalPending(u.id, u.role);
  }

  @Post('legal-accept')
  @HttpCode(200)
  @ApiZodBody(acceptLegalSchema)
  acceptLegal(@CurrentUser() u: AuthUser, @Req() req: AppRequest, @Body(new ZodPipe(acceptLegalSchema)) body: z.output<typeof acceptLegalSchema>) {
    return this.users.acceptLegal(u.id, u.role, body.documentIds, req.ip);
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
  notifications(@CurrentUser() u: AuthUser, @Query(new ZodPipe(paginationSchema)) q: z.output<typeof paginationSchema>) {
    return this.users.notifications(u.id, q.page, q.pageSize);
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
