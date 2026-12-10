import { randomUUID } from 'node:crypto';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { sanitizeImage } from '../storage/image-sanitizer';
import { mediaUrl } from '../catalog/catalog.mapper';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import type { updateProfileSchema } from '@travelcol/contracts';
import { PrismaService } from '../../common/prisma.service';
import { hashIp, humanCode } from '../../common/crypto';
import type { UserRole } from '../../generated/prisma/client';
import { cardInclude, publicServiceWhere, toCard } from '../catalog/catalog.mapper';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async setAvatar(userId: string, file: Express.Multer.File | undefined) {
    const type = validateUpload(file, 'image');
    const data = await sanitizeImage(file!.buffer, type.mime);
    const key = `public/avatars/${userId}/${randomUUID()}.${type.ext}`;
    await this.storage.put(key, data);
    const prev = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
    await this.prisma.user.update({ where: { id: userId }, data: { avatarKey: key } });
    if (prev.avatarKey) await this.storage.delete(prev.avatarKey).catch(() => undefined);
    return { avatarUrl: mediaUrl(key) };
  }

  async removeAvatar(userId: string) {
    const prev = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
    if (prev.avatarKey) {
      await this.prisma.user.update({ where: { id: userId }, data: { avatarKey: null } });
      await this.storage.delete(prev.avatarKey).catch(() => undefined);
    }
    return { avatarUrl: null };
  }

  /** Documentos que el usuario debe aceptar según su rol (Ley 1581 y Ley 1480: aceptación vigente). */
  private legalTypes(role: UserRole) {
    return role === 'PROVIDER' ? (['TERMS', 'PRIVACY', 'PROVIDER_TERMS'] as const) : (['TERMS', 'PRIVACY'] as const);
  }

  /**
   * Versiones vigentes que el usuario aún no ha aceptado. Cuando se publica una versión nueva de
   * los términos o de la política de datos, aparece aquí y el panel pide aceptarla.
   */
  async legalPending(userId: string, role: UserRole) {
    const types = this.legalTypes(role);
    const docs = await this.prisma.legalDocumentVersion.findMany({
      where: { type: { in: [...types] }, publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: 'desc' },
      select: { id: true, type: true, version: true, title: true, publishedAt: true },
    });
    const latest = types.map((t) => docs.find((d) => d.type === t)).filter((d): d is (typeof docs)[number] => !!d);
    if (!latest.length) return [];
    const accepted = await this.prisma.consentRecord.findMany({
      where: { userId, granted: true, legalDocumentId: { in: latest.map((d) => d.id) } },
      select: { legalDocumentId: true },
    });
    const ok = new Set(accepted.map((a) => a.legalDocumentId));
    return latest.filter((d) => !ok.has(d.id));
  }

  /** Registra la aceptación de las versiones vigentes indicadas (con la IP en hash, como en el registro). */
  async acceptLegal(userId: string, role: UserRole, documentIds: string[], ip?: string) {
    const pending = await this.legalPending(userId, role);
    const valid = pending.filter((d) => documentIds.includes(d.id));
    if (valid.length !== documentIds.length) throw new BadRequestException('Alguno de los documentos no está vigente o ya fue aceptado');
    await this.prisma.consentRecord.createMany({
      data: valid.map((d) => ({ userId, legalDocumentId: d.id, purpose: d.type, granted: true, ipHash: hashIp(ip) })),
    });
    return { accepted: valid.length };
  }

  async update(userId: string, input: z.output<typeof updateProfileSchema>) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fullName: input.fullName, phone: input.phone, marketingOptIn: input.marketingOptIn },
    });
    return { ok: true };
  }

  async favorites(userId: string) {
    const rows = await this.prisma.favorite.findMany({
      where: { userId, service: publicServiceWhere },
      orderBy: { createdAt: 'desc' },
      include: { service: { include: cardInclude } },
      take: 100,
    });
    return rows.map((r) => toCard(r.service));
  }

  async addFavorite(userId: string, serviceId: string) {
    const exists = await this.prisma.tourismService.findFirst({ where: { id: serviceId, ...publicServiceWhere }, select: { id: true } });
    if (!exists) throw new NotFoundException('Experiencia no encontrada');
    await this.prisma.favorite.upsert({ where: { userId_serviceId: { userId, serviceId } }, create: { userId, serviceId }, update: {} });
    return { favorite: true };
  }

  async removeFavorite(userId: string, serviceId: string) {
    await this.prisma.favorite.deleteMany({ where: { userId, serviceId } });
    return { favorite: false };
  }

  async notifications(userId: string, page: number, pageSize: number) {
    const [total, unread, items] = await this.prisma.$transaction([
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
      this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    return { items, unread, page, pageSize, total };
  }

  async readAll(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
    return { ok: true };
  }

  async exportData(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        email: true, fullName: true, phone: true, role: true, createdAt: true, marketingOptIn: true, emailVerifiedAt: true,
        consents: { select: { purpose: true, granted: true, createdAt: true, legalDocument: { select: { type: true, version: true } } } },
        bookings: { select: { code: true, serviceTitle: true, startsAt: true, status: true, totalCop: true, contactPhone: true, participants: { select: { fullName: true } } } },
        reviews: { select: { rating: true, comment: true, createdAt: true } },
        favorites: { select: { service: { select: { title: true } } } },
      },
    });
    return { generatedAt: new Date().toISOString(), data: user };
  }

  async requestDeletion(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ticket = await this.prisma.supportTicket.create({
      data: {
        radicado: `PQR-${humanCode(8)}`,
        userId,
        fullName: user.fullName,
        email: user.email,
        type: 'DATOS_PERSONALES',
        subject: 'Solicitud de supresión de datos personales',
        message: 'El titular solicita la supresión de sus datos. Conservar únicamente registros financieros y contables exigidos por ley.',
      },
    });
    return { radicado: ticket.radicado };
  }
}
