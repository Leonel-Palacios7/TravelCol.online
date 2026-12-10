import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { sanitizeImage } from '../storage/image-sanitizer';
import { mediaUrl } from '../catalog/catalog.mapper';

/** Fotos por negocio y por habitación: así cada ficha muestra lo que ofrece de verdad. */
export const MAX_BUSINESS_PHOTOS = 40;
export const MAX_ROOM_PHOTOS = 8;
export const MAX_UPLOAD_PER_REQUEST = 6;

type Row = { id: string; storageKey: string; alt: string; credit: string | null; sortOrder: number };
const toDto = (m: Row) => ({ id: m.id, url: mediaUrl(m.storageKey), alt: m.alt, credit: m.credit, sortOrder: m.sortOrder });

@Injectable()
export class BusinessMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  private async owned(userId: string, businessId: string) {
    const b = await this.prisma.business.findUnique({ where: { id: businessId }, select: { id: true, ownerId: true, name: true } });
    if (!b || b.ownerId !== userId) throw new NotFoundException('Negocio no encontrado');
    return b;
  }

  private async ownedRoom(userId: string, businessId: string, roomId: string) {
    await this.owned(userId, businessId);
    const r = await this.prisma.lodgingRoom.findFirst({ where: { id: roomId, businessId }, select: { id: true, name: true } });
    if (!r) throw new NotFoundException('Habitación no encontrada');
    return r;
  }

  /** Valida y limpia (sin EXIF/GPS) todas las fotos antes de guardar nada. */
  private async prepare(files: unknown, prefix: string) {
    if (!Array.isArray(files) || files.length === 0) throw new BadRequestException('Adjunta al menos una foto');
    if (files.length > MAX_UPLOAD_PER_REQUEST) throw new BadRequestException(`Máximo ${MAX_UPLOAD_PER_REQUEST} fotos por envío`);
    const out: Array<{ key: string; mime: string; data: Buffer }> = [];
    for (const f of files as Express.Multer.File[]) {
      const type = validateUpload(f, 'image');
      out.push({ key: `${prefix}/${randomUUID()}.${type.ext}`, mime: type.mime, data: await sanitizeImage(f.buffer, type.mime) });
    }
    return out;
  }

  async list(userId: string, businessId: string) {
    await this.owned(userId, businessId);
    const rows = await this.prisma.businessMedia.findMany({ where: { businessId }, orderBy: { sortOrder: 'asc' } });
    return rows.map(toDto);
  }

  async upload(userId: string, businessId: string, files: unknown, alt: string | undefined) {
    const b = await this.owned(userId, businessId);
    const count = await this.prisma.businessMedia.count({ where: { businessId } });
    const n = Array.isArray(files) ? files.length : 0;
    // Límite según el plan (Gratis 3, Destacado 15, Premium 40); nunca más que el máximo técnico.
    const plan = await this.prisma.business.findUnique({ where: { id: businessId }, select: { plan: { select: { maxPhotos: true, name: true } } } });
    const max = Math.min(plan?.plan.maxPhotos ?? MAX_BUSINESS_PHOTOS, MAX_BUSINESS_PHOTOS);
    if (count + n > max) throw new ConflictException(`Tu plan ${plan?.plan.name ?? ''} permite hasta ${max} fotos`.replace('  ', ' '));
    const photos = await this.prepare(files, `public/businesses/${businessId}`);
    for (const p of photos) await this.storage.put(p.key, p.data);
    try {
      await this.prisma.businessMedia.createMany({
        data: photos.map((p, i) => ({ businessId, storageKey: p.key, mimeType: p.mime, sizeBytes: p.data.length, alt: alt?.slice(0, 200) || b.name, sortOrder: count + i })),
      });
    } catch (e) {
      for (const p of photos) await this.storage.delete(p.key);
      throw e;
    }
    await this.audit.log({ actorId: userId, action: 'BUSINESS_MEDIA_UPLOADED', entityType: 'Business', entityId: businessId, metadata: { count: photos.length } });
    return this.list(userId, businessId);
  }

  async remove(userId: string, businessId: string, mediaId: string) {
    await this.owned(userId, businessId);
    const m = await this.prisma.businessMedia.findFirst({ where: { id: mediaId, businessId } });
    if (!m) throw new NotFoundException('Foto no encontrada');
    await this.prisma.businessMedia.delete({ where: { id: m.id } });
    if (!m.storageKey.startsWith('static:')) await this.storage.delete(m.storageKey).catch(() => undefined);
    await this.audit.log({ actorId: userId, action: 'BUSINESS_MEDIA_DELETED', entityType: 'Business', entityId: businessId, metadata: { mediaId } });
    return this.list(userId, businessId);
  }

  /** Pone una foto de portada (primera); las demás conservan su orden. */
  async makeCover(userId: string, businessId: string, mediaId: string) {
    await this.owned(userId, businessId);
    const rows = await this.prisma.businessMedia.findMany({ where: { businessId }, orderBy: { sortOrder: 'asc' }, select: { id: true } });
    if (!rows.some((r) => r.id === mediaId)) throw new NotFoundException('Foto no encontrada');
    const ordered = [mediaId, ...rows.map((r) => r.id).filter((id) => id !== mediaId)];
    await this.prisma.$transaction(ordered.map((id, i) => this.prisma.businessMedia.update({ where: { id }, data: { sortOrder: i } })));
    return this.list(userId, businessId);
  }

  // ------------------------------------------------------------ Habitaciones
  async listRoom(userId: string, businessId: string, roomId: string) {
    await this.ownedRoom(userId, businessId, roomId);
    const rows = await this.prisma.lodgingRoomMedia.findMany({ where: { roomId }, orderBy: { sortOrder: 'asc' } });
    return rows.map(toDto);
  }

  async uploadRoom(userId: string, businessId: string, roomId: string, files: unknown) {
    const r = await this.ownedRoom(userId, businessId, roomId);
    const count = await this.prisma.lodgingRoomMedia.count({ where: { roomId } });
    const n = Array.isArray(files) ? files.length : 0;
    if (count + n > MAX_ROOM_PHOTOS) throw new ConflictException(`Cada habitación puede tener hasta ${MAX_ROOM_PHOTOS} fotos`);
    const photos = await this.prepare(files, `public/rooms/${roomId}`);
    for (const p of photos) await this.storage.put(p.key, p.data);
    try {
      await this.prisma.lodgingRoomMedia.createMany({
        data: photos.map((p, i) => ({ roomId, storageKey: p.key, mimeType: p.mime, sizeBytes: p.data.length, alt: r.name, sortOrder: count + i })),
      });
    } catch (e) {
      for (const p of photos) await this.storage.delete(p.key);
      throw e;
    }
    await this.audit.log({ actorId: userId, action: 'LODGING_ROOM_MEDIA_UPLOADED', entityType: 'LodgingRoom', entityId: roomId, metadata: { count: photos.length } });
    return this.listRoom(userId, businessId, roomId);
  }

  async removeRoom(userId: string, businessId: string, roomId: string, mediaId: string) {
    await this.ownedRoom(userId, businessId, roomId);
    const m = await this.prisma.lodgingRoomMedia.findFirst({ where: { id: mediaId, roomId } });
    if (!m) throw new NotFoundException('Foto no encontrada');
    await this.prisma.lodgingRoomMedia.delete({ where: { id: m.id } });
    if (!m.storageKey.startsWith('static:')) await this.storage.delete(m.storageKey).catch(() => undefined);
    return this.listRoom(userId, businessId, roomId);
  }
}
