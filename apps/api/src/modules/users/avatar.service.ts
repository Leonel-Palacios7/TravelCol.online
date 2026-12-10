import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { mediaUrl } from '../catalog/catalog.mapper';

/** Lado de la foto de perfil guardada (cuadrada). */
export const AVATAR_SIZE = 400;

/**
 * Foto de perfil: se valida el tipo real (JPG, PNG o WebP), se recorta cuadrada al centro, se
 * convierte a WebP sin metadatos (EXIF/GPS) y reemplaza a la anterior, que se borra.
 */
@Injectable()
export class AvatarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  async upload(userId: string, file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Adjunta una foto');
    validateUpload(file, 'image');
    let data: Buffer;
    try {
      data = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
        .rotate()
        .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: 'cover', position: 'attention' })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new BadRequestException('No pudimos leer la imagen. Prueba con otra foto JPG, PNG o WebP.');
    }
    const key = `public/avatars/${userId}/${randomUUID()}.webp`;
    await this.storage.put(key, data);
    const before = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
    try {
      await this.prisma.user.update({ where: { id: userId }, data: { avatarKey: key } });
    } catch (e) {
      await this.storage.delete(key);
      throw e;
    }
    if (before.avatarKey) await this.storage.delete(before.avatarKey).catch(() => undefined);
    await this.audit.log({ actorId: userId, action: 'USER_AVATAR_UPDATED', entityType: 'User', entityId: userId });
    return { avatarUrl: mediaUrl(key) };
  }

  async remove(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
    if (u.avatarKey) {
      await this.prisma.user.update({ where: { id: userId }, data: { avatarKey: null } });
      await this.storage.delete(u.avatarKey).catch(() => undefined);
      await this.audit.log({ actorId: userId, action: 'USER_AVATAR_REMOVED', entityType: 'User', entityId: userId });
    }
    return { avatarUrl: null };
  }
}
