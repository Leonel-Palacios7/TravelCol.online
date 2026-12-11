import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { mediaUrl } from '../catalog/catalog.mapper';

/** Lado máximo del logo guardado. Se conserva la proporción y la transparencia. */
export const LOGO_SIZE = 400;

/**
 * Logo propio del negocio (beneficio del plan Premium). Se valida el tipo real (JPG, PNG o WebP),
 * se ajusta dentro de 400×400 sin recortar, se convierte a WebP sin metadatos y reemplaza al anterior.
 * Si el negocio baja de plan, el logo se conserva pero deja de mostrarse.
 */
@Injectable()
export class BusinessLogoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  private async owned(userId: string, businessId: string) {
    const b = await this.prisma.business.findUnique({
      where: { id: businessId },
      select: { id: true, ownerId: true, logoKey: true, plan: { select: { name: true, logoEnabled: true } } },
    });
    if (!b || b.ownerId !== userId) throw new NotFoundException('Negocio no encontrado');
    return b;
  }

  async get(userId: string, businessId: string) {
    const b = await this.owned(userId, businessId);
    return { logoUrl: b.logoKey ? mediaUrl(b.logoKey) : null, enabled: b.plan.logoEnabled, planName: b.plan.name };
  }

  async upload(userId: string, businessId: string, file: Express.Multer.File | undefined) {
    const b = await this.owned(userId, businessId);
    if (!b.plan.logoEnabled) throw new ForbiddenException('El logo propio está incluido en el plan Premium');
    if (!file) throw new BadRequestException('Adjunta el logo');
    validateUpload(file, 'image');
    let data: Buffer;
    try {
      data = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
        .rotate()
        .resize({ width: LOGO_SIZE, height: LOGO_SIZE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 90, alphaQuality: 100 })
        .toBuffer();
    } catch {
      throw new BadRequestException('No pudimos leer la imagen. Prueba con otro archivo JPG, PNG o WebP.');
    }
    const key = `public/businesses/${businessId}/logo-${randomUUID()}.webp`;
    await this.storage.put(key, data);
    try {
      await this.prisma.business.update({ where: { id: businessId }, data: { logoKey: key } });
    } catch (e) {
      await this.storage.delete(key);
      throw e;
    }
    if (b.logoKey) await this.storage.delete(b.logoKey).catch(() => undefined);
    await this.audit.log({ actorId: userId, action: 'BUSINESS_LOGO_UPDATED', entityType: 'Business', entityId: businessId });
    return { logoUrl: mediaUrl(key), enabled: true, planName: b.plan.name };
  }

  async remove(userId: string, businessId: string) {
    const b = await this.owned(userId, businessId);
    if (b.logoKey) {
      await this.prisma.business.update({ where: { id: businessId }, data: { logoKey: null } });
      await this.storage.delete(b.logoKey).catch(() => undefined);
      await this.audit.log({ actorId: userId, action: 'BUSINESS_LOGO_REMOVED', entityType: 'Business', entityId: businessId });
    }
    return { logoUrl: null, enabled: b.plan.logoEnabled, planName: b.plan.name };
  }
}
