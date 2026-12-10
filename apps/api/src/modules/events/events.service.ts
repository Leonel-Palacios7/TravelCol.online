import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { fechaColombia, type EventPublicDto, type EventStatus, type eventListQuerySchema, type eventModerationSchema, type eventProposalSchema } from '@travelcol/contracts';
import type { z } from 'zod';
import { AuditService } from '../../common/audit.service';
import { PrismaService } from '../../common/prisma.service';
import { uniqueSlug } from '../../common/slug';
import type { AuthUser } from '../../common/auth.decorators';
import { NotificationsService } from '../notifications/notifications.service';

const PUBLIC_SELECT = {
  id: true, slug: true, title: true, category: true, description: true, startsAt: true, endsAt: true, venue: true, address: true,
  latitude: true, longitude: true, priceInfo: true, organizerName: true, organizerPhone: true, website: true, isFeatured: true, isDemo: true,
  destination: { select: { slug: true, name: true } },
} as const;

type Row = {
  id: string; slug: string; title: string; category: EventPublicDto['category']; description: string; startsAt: Date; endsAt: Date | null;
  venue: string; address: string | null; latitude: { toNumber(): number } | null; longitude: { toNumber(): number } | null; priceInfo: string | null;
  organizerName: string; organizerPhone: string | null; website: string | null; isFeatured: boolean; isDemo: boolean; destination: { slug: string; name: string };
};

const toDto = (e: Row): EventPublicDto => ({
  ...e,
  startsAt: e.startsAt.toISOString(),
  endsAt: e.endsAt?.toISOString() ?? null,
  latitude: e.latitude ? e.latitude.toNumber() : null,
  longitude: e.longitude ? e.longitude.toNumber() : null,
});

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  /** Eventos que aún no terminan. Sin hora de cierre, un evento se considera de 6 horas. */
  async listUpcoming(q: z.output<typeof eventListQuerySchema>): Promise<EventPublicDto[]> {
    const now = new Date();
    const rows = await this.prisma.event.findMany({
      where: {
        status: 'PUBLISHED',
        ...(q.destination ? { destination: { slug: q.destination } } : {}),
        ...(q.category ? { category: q.category } : {}),
        OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: new Date(now.getTime() - 6 * 3600_000) } }],
      },
      orderBy: [{ startsAt: 'asc' }, { isFeatured: 'desc' }],
      take: q.limit,
      select: PUBLIC_SELECT,
    });
    return rows.map(toDto);
  }

  async findPublished(slug: string): Promise<EventPublicDto | null> {
    const e = await this.prisma.event.findFirst({ where: { slug, status: 'PUBLISHED' }, select: PUBLIC_SELECT });
    return e ? toDto(e) : null;
  }

  async propose(b: z.output<typeof eventProposalSchema>, userId: string | null) {
    const destination = await this.prisma.destination.findFirst({ where: { slug: b.destinationSlug, isActive: true }, select: { id: true, name: true } });
    if (!destination) throw new BadRequestException('Elige un municipio válido');
    const event = await this.prisma.event.create({
      data: {
        slug: uniqueSlug(b.title),
        destinationId: destination.id,
        title: b.title,
        category: b.category,
        description: b.description,
        startsAt: fechaColombia(b.startsAt),
        endsAt: b.endsAt ? fechaColombia(b.endsAt) : null,
        venue: b.venue,
        address: b.address ?? null,
        priceInfo: b.priceInfo ?? null,
        organizerName: b.organizerName,
        organizerEmail: b.organizerEmail,
        organizerPhone: b.organizerPhone,
        website: b.website ?? null,
        submittedById: userId,
      },
      select: { id: true, slug: true, title: true },
    });
    await this.notifications.notifyAdmins({ type: 'EVENT_PROPOSED', title: 'Nuevo evento por revisar', body: `${event.title} · ${destination.name}`, link: '/admin/eventos' });
    await this.notifications.queueEmail(b.organizerEmail, 'EVENT_RECEIVED', `Recibimos tu evento «${event.title}»`, {
      nombre: b.organizerName,
      mensaje: `Recibimos «${event.title}» para el calendario de ${destination.name}. Lo revisamos antes de publicarlo (normalmente en un día hábil) y te avisamos por este medio.`,
    });
    return { id: event.id, status: 'PENDING' as const };
  }

  adminList(status: EventStatus) {
    return this.prisma.event.findMany({
      where: { status },
      orderBy: status === 'PENDING' ? { createdAt: 'asc' } : { startsAt: 'desc' },
      take: 200,
      include: { destination: { select: { slug: true, name: true } } },
    });
  }

  async moderate(actor: AuthUser, id: string, b: z.output<typeof eventModerationSchema>) {
    const e = await this.prisma.event.findUnique({ where: { id }, select: { id: true, status: true, title: true, slug: true, organizerEmail: true, organizerName: true } });
    if (!e) throw new NotFoundException('Evento no encontrado');
    if (b.status === 'REJECTED' && !b.note) throw new BadRequestException('Escribe el motivo del rechazo para el organizador');
    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.event.update({
        where: { id },
        data: {
          status: b.status,
          moderationNote: b.note ?? null,
          ...(b.isFeatured !== undefined ? { isFeatured: b.isFeatured } : {}),
          ...(b.latitude !== undefined && b.longitude !== undefined ? { latitude: b.latitude, longitude: b.longitude } : {}),
          reviewedById: actor.id,
          reviewedAt: new Date(),
        },
        select: { id: true, status: true },
      });
      await this.audit.log({ actorId: actor.id, action: `EVENT_${b.status}`, entityType: 'Event', entityId: id, metadata: { note: b.note ?? null } }, tx);
      return u;
    });
    if (e.status !== b.status && (b.status === 'PUBLISHED' || b.status === 'REJECTED')) {
      const publicado = b.status === 'PUBLISHED';
      await this.notifications.queueEmail(e.organizerEmail, 'EVENT_DECISION', publicado ? `Tu evento «${e.title}» ya está publicado` : `Tu evento «${e.title}» no fue publicado`, {
        nombre: e.organizerName,
        mensaje: publicado ? `«${e.title}» ya aparece en el calendario de eventos de TravelCol.online.` : `No pudimos publicar «${e.title}». Motivo: ${b.note}`,
        ...(publicado ? { link: `/eventos?evento=${encodeURIComponent(e.slug)}` } : {}),
      });
    }
    return updated;
  }
}
