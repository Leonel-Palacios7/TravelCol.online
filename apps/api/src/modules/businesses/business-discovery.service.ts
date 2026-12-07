import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { z } from 'zod';
import type { adminBusinessReviewListSchema, businessMapSchema, businessReviewCreateSchema } from '@travelcol/contracts';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { pageArgs } from '../../common/pagination';
import { NotificationsService } from '../notifications/notifications.service';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { sanitizeImage } from '../storage/image-sanitizer';
import { mediaUrl } from '../catalog/catalog.mapper';
import type { AuthUser } from '../../common/auth.decorators';
import { publicSelect, toPublicBusiness } from './businesses.service';

export const MAX_REVIEW_PHOTOS = 3;
const URL_RE = /(https?:\/\/|www\.)/i;

const reviewSelect = {
  id: true, rating: true, comment: true, createdAt: true, userId: true,
  user: { select: { fullName: true } },
  photos: { orderBy: { sortOrder: 'asc' }, select: { id: true, storageKey: true } },
} satisfies Prisma.BusinessReviewSelect;

type ReviewRow = Prisma.BusinessReviewGetPayload<{ select: typeof reviewSelect }>;

/** Solo el primer nombre y la inicial del apellido: la reseña es pública. */
export function nombrePublico(fullName: string) {
  const [nombre, apellido] = fullName.trim().split(/\s+/);
  return apellido ? `${nombre} ${apellido[0]!.toUpperCase()}.` : (nombre ?? 'Usuario');
}

const toReview = (r: ReviewRow, stayed = false) => ({
  id: r.id,
  /** El autor tuvo una estadía confirmada en este hospedaje (reservada por TravelCol). */
  stayed,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt.toISOString(),
  author: nombrePublico(r.user.fullName),
  photos: r.photos.map((p) => ({ id: p.id, url: mediaUrl(p.storageKey) })),
});

/** Descubrir y comparar: favoritos, reseñas con fotos y mapa del directorio de negocios. */
@Injectable()
export class BusinessDiscoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
  ) {}

  // ------------------------------------------------------------------ Mapa
  async mapPins(q: z.output<typeof businessMapSchema>) {
    const rows = await this.prisma.business.findMany({
      where: {
        status: 'ACTIVE',
        latitude: { not: null },
        destination: q.destination ? { slug: q.destination } : undefined,
        category: q.category ? { slug: q.category } : undefined,
      },
      take: 1000,
      orderBy: { name: 'asc' },
      select: {
        slug: true, name: true, latitude: true, longitude: true, address: true, ratingAvg: true, ratingCount: true,
        category: { select: { slug: true, name: true, icon: true } },
      },
    });
    return rows.map(({ latitude, longitude, ratingAvg, ...r }) => ({
      ...r,
      lat: Number(latitude),
      lng: Number(longitude),
      rating: { avg: Number(ratingAvg), count: r.ratingCount },
    }));
  }

  // ------------------------------------------------------------------ Reseñas
  async reviews(slug: string, page = 1, pageSize = 10) {
    const b = await this.prisma.business.findFirst({ where: { slug, status: 'ACTIVE' }, select: { id: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    const where: Prisma.BusinessReviewWhereInput = { businessId: b.id, status: 'PUBLISHED' };
    const [total, rows, dist] = await this.prisma.$transaction([
      this.prisma.businessReview.count({ where }),
      this.prisma.businessReview.findMany({ where, orderBy: { createdAt: 'desc' }, ...pageArgs(page, pageSize), select: reviewSelect }),
      this.prisma.businessReview.groupBy({ by: ['rating'], where, orderBy: { rating: 'desc' }, _count: true }),
    ]);
    const distribution = Object.fromEntries([5, 4, 3, 2, 1].map((n) => [n, dist.find((d) => d.rating === n)?._count ?? 0]));
    // Sello "Se hospedó aquí": estadía confirmada reservada por TravelCol que ya empezó.
    const stays = rows.length
      ? await this.prisma.lodgingBooking.findMany({
          where: { businessId: b.id, userId: { in: rows.map((r) => r.userId) }, status: { in: ['CONFIRMED', 'COMPLETED'] }, checkIn: { lte: new Date() } },
          distinct: ['userId'], select: { userId: true },
        })
      : [];
    const stayed = new Set(stays.map((s) => s.userId));
    return { items: rows.map((r) => toReview(r, stayed.has(r.userId))), total, page, pageSize, distribution };
  }

  async createReview(
    user: Pick<AuthUser, 'id' | 'emailVerified'>,
    businessId: string,
    input: z.output<typeof businessReviewCreateSchema>,
    uploaded: unknown = [],
  ) {
    // Solo se aceptan archivos de Multer en un arreglo; cualquier otra forma se rechaza.
    if (!Array.isArray(uploaded)) throw new BadRequestException('Fotos no válidas');
    const files = uploaded as Express.Multer.File[];
    const b = await this.prisma.business.findFirst({ where: { id: businessId, status: 'ACTIVE' }, select: { id: true, ownerId: true, name: true, slug: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo para publicar reseñas');
    if (b.ownerId === user.id) throw new ForbiddenException('No puedes reseñar tu propio negocio');
    if (files.length > MAX_REVIEW_PHOTOS) throw new BadRequestException(`Máximo ${MAX_REVIEW_PHOTOS} fotos por reseña`);
    const existing = await this.prisma.businessReview.findUnique({ where: { businessId_userId: { businessId, userId: user.id } }, select: { id: true } });
    if (existing) throw new ConflictException('Ya reseñaste este negocio');

    // Valida y limpia todas las fotos antes de escribir nada (quita EXIF/GPS y descarta archivos corruptos).
    const reviewId = randomUUID();
    const photos: Array<{ key: string; mime: string; data: Buffer }> = [];
    for (const f of files) {
      const type = validateUpload(f, 'image');
      photos.push({ key: `public/business-reviews/${reviewId}/${randomUUID()}.${type.ext}`, mime: type.mime, data: await sanitizeImage(f.buffer, type.mime) });
    }
    // Anti-spam básico: con enlaces queda oculta hasta moderación.
    const status = URL_RE.test(input.comment) ? 'HIDDEN' : 'PUBLISHED';
    for (const p of photos) await this.storage.put(p.key, p.data);
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.businessReview.create({
          data: {
            id: reviewId, businessId, userId: user.id, rating: input.rating, comment: input.comment, status,
            moderationNote: status === 'HIDDEN' ? 'Contiene enlaces: requiere moderación' : null,
            photos: { create: photos.map((p, i) => ({ storageKey: p.key, mimeType: p.mime, sizeBytes: p.data.length, sortOrder: i })) },
          },
        });
        await this.recalcRating(tx, businessId);
        await this.notifications.notify({ userId: b.ownerId, type: 'BUSINESS_REVIEW_RECEIVED', title: 'Nueva reseña de tu negocio', body: `${input.rating}/5 · ${b.name}`, link: `/negocios/${b.slug}` }, tx);
      });
    } catch (e) {
      for (const p of photos) await this.storage.delete(p.key);
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Ya reseñaste este negocio');
      throw e;
    }
    return { id: reviewId, status };
  }

  /** Promedio y conteo denormalizados para ordenar y filtrar el directorio sin agregaciones por fila. */
  private async recalcRating(tx: Prisma.TransactionClient, businessId: string) {
    const agg = await tx.businessReview.aggregate({ where: { businessId, status: 'PUBLISHED' }, _avg: { rating: true }, _count: true });
    await tx.business.update({
      where: { id: businessId },
      data: { ratingAvg: new Prisma.Decimal((agg._avg.rating ?? 0).toFixed(2)), ratingCount: agg._count },
    });
  }

  async adminReviews(q: z.output<typeof adminBusinessReviewListSchema>) {
    const where: Prisma.BusinessReviewWhereInput = { status: q.status };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.businessReview.count({ where }),
      this.prisma.businessReview.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...pageArgs(q.page, q.pageSize),
        select: { ...reviewSelect, status: true, moderationNote: true, business: { select: { name: true, slug: true } } },
      }),
    ]);
    return {
      items: rows.map((r) => ({ ...toReview(r), status: r.status, moderationNote: r.moderationNote, business: r.business })),
      total, page: q.page, pageSize: q.pageSize,
    };
  }

  async moderate(actorId: string, id: string, status: 'PUBLISHED' | 'HIDDEN', reason: string) {
    const r = await this.prisma.businessReview.findUnique({ where: { id }, select: { businessId: true } });
    if (!r) throw new NotFoundException('Reseña no encontrada');
    await this.prisma.$transaction(async (tx) => {
      await tx.businessReview.update({ where: { id }, data: { status, moderationNote: reason } });
      await this.recalcRating(tx, r.businessId);
      await this.audit.log({ actorId, action: 'BUSINESS_REVIEW_MODERATED', entityType: 'BusinessReview', entityId: id, metadata: { status, reason } }, tx);
    });
    return { ok: true };
  }

  // ------------------------------------------------------------------ Favoritos
  async favorites(userId: string) {
    const rows = await this.prisma.businessFavorite.findMany({
      where: { userId, business: { status: 'ACTIVE' } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { business: { select: publicSelect } },
    });
    return rows.map((r) => toPublicBusiness(r.business));
  }

  async favoriteIds(userId: string) {
    const rows = await this.prisma.businessFavorite.findMany({ where: { userId }, select: { businessId: true }, take: 500 });
    return rows.map((r) => r.businessId);
  }

  async addFavorite(userId: string, businessId: string) {
    const b = await this.prisma.business.findFirst({ where: { id: businessId, status: 'ACTIVE' }, select: { id: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    await this.prisma.businessFavorite.upsert({ where: { userId_businessId: { userId, businessId } }, create: { userId, businessId }, update: {} });
    return { ok: true };
  }

  async removeFavorite(userId: string, businessId: string) {
    await this.prisma.businessFavorite.deleteMany({ where: { userId, businessId } });
    return { ok: true };
  }
}
