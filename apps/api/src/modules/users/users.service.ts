import { aIngles, type Idioma } from '../../common/i18n-en';
import '../../common/i18n-notificaciones';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import type { updateProfileSchema } from '@travelcol/contracts';
import { PrismaService } from '../../common/prisma.service';
import { humanCode } from '../../common/crypto';
import { cardInclude, publicServiceWhere, toCard } from '../catalog/catalog.mapper';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async update(userId: string, input: z.output<typeof updateProfileSchema>) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fullName: input.fullName, phone: input.phone, marketingOptIn: input.marketingOptIn },
    });
    return { ok: true };
  }

  /**
   * Documentos legales vigentes (Términos y Privacidad) que el usuario aún no ha aceptado en su
   * versión actual. Cuando se publica una versión nueva, aparece aquí hasta que la acepte.
   */
  async legalPending(userId: string, now = new Date()) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    // Los anfitriones además deben aceptar la versión vigente de las condiciones para proveedores.
    const tipos = user.role === 'PROVIDER' ? (['TERMS', 'PRIVACY', 'PROVIDER_TERMS'] as const) : (['TERMS', 'PRIVACY'] as const);
    const docs = await this.prisma.legalDocumentVersion.findMany({
      where: { type: { in: [...tipos] }, publishedAt: { lte: now } },
      orderBy: { publishedAt: 'desc' },
      select: { id: true, type: true, version: true, title: true, publishedAt: true },
    });
    const latest = tipos.map((t) => docs.find((d) => d.type === t)).filter((d) => d !== undefined);
    if (latest.length === 0) return { pending: [] };
    const accepted = await this.prisma.consentRecord.findMany({
      where: { userId, granted: true, legalDocumentId: { in: latest.map((d) => d.id) } },
      select: { legalDocumentId: true },
    });
    const ok = new Set(accepted.map((a) => a.legalDocumentId));
    return { pending: latest.filter((d) => !ok.has(d.id)) };
  }

  async acceptLegal(userId: string, documentIds: string[], ipHash: string | null) {
    const { pending } = await this.legalPending(userId);
    const ids = new Set(documentIds);
    const toAccept = pending.filter((d) => ids.has(d.id));
    if (toAccept.length === 0) return { accepted: 0, pending: pending.length };
    await this.prisma.consentRecord.createMany({
      data: toAccept.map((d) => ({ userId, legalDocumentId: d.id, purpose: d.type, granted: true, ipHash })),
    });
    return { accepted: toAccept.length, pending: pending.length - toAccept.length };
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

  async notifications(userId: string, page: number, pageSize: number, idioma: Idioma = 'es') {
    const [total, unread, items] = await this.prisma.$transaction([
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
      this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    const traducidas = idioma === 'en' ? items.map((n) => ({ ...n, title: aIngles(n.title), body: aIngles(n.body) })) : items;
    return { items: traducidas, unread, page, pageSize, total };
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
