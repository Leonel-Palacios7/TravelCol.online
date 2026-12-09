import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { z } from 'zod';
import type {
  adminReportListSchema, adminVerificationListSchema, reportCreateSchema, reportResolveSchema, verificationReviewSchema,
} from '@travelcol/contracts';
import { REPORT_REASON_LABELS, VERIFICATION_DOC_LABELS } from '@travelcol/contracts';
import { Prisma, type BusinessVerificationDocType } from '../../generated/prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { pageArgs } from '../../common/pagination';
import type { AuthUser } from '../../common/auth.decorators';
import { NotificationsService } from '../notifications/notifications.service';
import { StorageService } from '../storage/storage.service';
import { validateUpload } from '../storage/file-validation';
import { sanitizeImage } from '../storage/image-sanitizer';
import { nombrePublico } from './business-discovery.service';

const URL_RE = /(https?:\/\/|www\.)/i;
const PAGE = 20;
/** Conversaciones nuevas que un viajero puede abrir por día (frena el spam a negocios). */
export const MAX_NEW_CONVERSATIONS_PER_DAY = 15;
/** Mensajes visibles al abrir una conversación (los más recientes). */
const THREAD_LIMIT = 200;
/** Mínimo de conversaciones en 90 días para publicar el tiempo de respuesta. */
const MIN_FOR_METRICS = 3;
const MAX_PENDING_DOCS = 5;

type Actor = Pick<AuthUser, 'id' | 'role'>;
type Viewer = Pick<AuthUser, 'id' | 'emailVerified'>;
const preview = (body: string) => (body.length > 140 ? `${body.slice(0, 137)}…` : body);

/**
 * Mensajes y confianza del directorio:
 * - Conversaciones viajero ↔ negocio (una por pareja), con marcas de lectura y bloqueo por el dueño.
 * - Tiempo y tasa de respuesta del negocio (últimos 90 días).
 * - Verificación documental del negocio (RUT, Cámara de Comercio o RNT) revisada por la administración.
 * - Reportes de negocios por parte de usuarios, con cola de moderación.
 */
@Injectable()
export class TrustService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
  ) {}

  // ================================================================ Mensajes
  /** Primer mensaje (o siguiente) de un viajero a un negocio publicado. */
  async messageBusiness(user: Viewer, businessId: string, body: string) {
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo para escribir a los negocios');
    const b = await this.prisma.business.findFirst({ where: { id: businessId, status: 'ACTIVE' }, select: { id: true, ownerId: true, name: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado o no disponible');
    if (b.ownerId === user.id) throw new ForbiddenException('No puedes escribirle a tu propio negocio');

    const existing = await this.prisma.businessConversation.findUnique({ where: { businessId_travelerId: { businessId, travelerId: user.id } }, select: { id: true } });
    if (!existing) {
      const desde = new Date(Date.now() - 24 * 3600_000);
      const nuevas = await this.prisma.businessConversation.count({ where: { travelerId: user.id, createdAt: { gte: desde } } });
      if (nuevas >= MAX_NEW_CONVERSATIONS_PER_DAY) throw new ForbiddenException('Llegaste al límite de conversaciones nuevas por hoy. Intenta mañana.');
    }
    const conv = existing ?? (await this.prisma.businessConversation.upsert({
      where: { businessId_travelerId: { businessId, travelerId: user.id } },
      create: { businessId, travelerId: user.id },
      update: {},
      select: { id: true },
    }));
    return this.send({ id: user.id }, conv.id, body);
  }

  /** Envía un mensaje en una conversación donde el usuario es el viajero o el dueño del negocio. */
  async send(user: Pick<AuthUser, 'id'>, conversationId: string, rawBody: string) {
    const body = rawBody.trim();
    if (!body) throw new BadRequestException('Escribe un mensaje');
    return this.prisma.$transaction(async (tx) => {
      // Bloquea la fila: las marcas de lectura y "primera respuesta" no se pisan entre envíos simultáneos.
      await tx.$queryRaw`SELECT id FROM business_conversations WHERE id = ${conversationId}::uuid FOR UPDATE`;
      const c = await tx.businessConversation.findUnique({
        where: { id: conversationId },
        include: { business: { select: { id: true, ownerId: true, name: true, slug: true } }, traveler: { select: { id: true, fullName: true, email: true } } },
      });
      if (!c) throw new NotFoundException('Conversación no encontrada');
      const fromOwner = c.business.ownerId === user.id;
      if (!fromOwner && c.travelerId !== user.id) throw new NotFoundException('Conversación no encontrada');
      if (!fromOwner && c.blockedAt) throw new ForbiddenException('Este negocio no recibe más mensajes tuyos');

      const now = new Date();
      // Avisar solo si el destinatario ya había leído todo: un aviso por tanda, no por mensaje.
      const recipientRead = fromOwner ? c.travelerReadAt : c.ownerReadAt;
      const recipientCaughtUp = c.lastMessagePreview === '' || (!!recipientRead && recipientRead >= c.lastMessageAt);
      const msg = await tx.businessMessage.create({
        data: { conversationId, senderId: user.id, fromOwner, body, hasLink: URL_RE.test(body) },
        select: { id: true, body: true, fromOwner: true, hasLink: true, createdAt: true },
      });
      await tx.businessConversation.update({
        where: { id: conversationId },
        data: {
          lastMessageAt: now,
          lastMessagePreview: preview(body),
          ...(fromOwner ? { ownerReadAt: now } : { travelerReadAt: now }),
          ...(!fromOwner && !c.firstTravelerMessageAt ? { firstTravelerMessageAt: now } : {}),
          ...(fromOwner && c.firstTravelerMessageAt && !c.firstOwnerReplyAt ? { firstOwnerReplyAt: now } : {}),
        },
      });
      if (recipientCaughtUp) {
        if (fromOwner) {
          await this.notifications.notify({ userId: c.travelerId, type: 'BUSINESS_MESSAGE', title: `${c.business.name} te respondió`, body: preview(body), link: `/cuenta/mensajes/${conversationId}` }, tx);
          await this.notifications.queueEmail(c.traveler.email, 'business-message', `${c.business.name} te respondió en TravelCol`, { business: c.business.name, link: `/cuenta/mensajes/${conversationId}` }, tx);
        } else {
          const owner = await tx.user.findUnique({ where: { id: c.business.ownerId }, select: { email: true } });
          await this.notifications.notify({ userId: c.business.ownerId, type: 'BUSINESS_MESSAGE', title: `Mensaje nuevo para ${c.business.name}`, body: preview(body), link: `/cuenta/mensajes/${conversationId}` }, tx);
          if (owner) await this.notifications.queueEmail(owner.email, 'business-message', `Tienes un mensaje nuevo para ${c.business.name}`, { business: c.business.name, link: `/cuenta/mensajes/${conversationId}` }, tx);
        }
      }
      if (fromOwner && c.firstTravelerMessageAt && !c.firstOwnerReplyAt) await this.recalcResponse(c.business.id, tx);
      return { conversationId, message: { ...msg, createdAt: msg.createdAt.toISOString(), mine: true } };
    });
  }

  async conversations(userId: string, como: 'viajero' | 'negocio', page: number) {
    const where: Prisma.BusinessConversationWhereInput =
      como === 'viajero' ? { travelerId: userId } : { business: { ownerId: userId } };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.businessConversation.count({ where }),
      this.prisma.businessConversation.findMany({
        where, orderBy: { lastMessageAt: 'desc' }, ...pageArgs(page, PAGE),
        select: {
          id: true, lastMessageAt: true, lastMessagePreview: true, travelerReadAt: true, ownerReadAt: true, blockedAt: true,
          business: { select: { name: true, slug: true, category: { select: { slug: true, name: true } } } },
          traveler: { select: { fullName: true } },
        },
      }),
    ]);
    return {
      total, page, pageSize: PAGE,
      items: rows.map((r) => {
        const leido = como === 'viajero' ? r.travelerReadAt : r.ownerReadAt;
        return {
          id: r.id,
          title: como === 'viajero' ? r.business.name : nombrePublico(r.traveler.fullName),
          subtitle: como === 'viajero' ? r.business.category.name : r.business.name,
          business: { name: r.business.name, slug: r.business.slug, categorySlug: r.business.category.slug },
          preview: r.lastMessagePreview,
          lastMessageAt: r.lastMessageAt.toISOString(),
          unread: !!r.lastMessagePreview && (!leido || leido < r.lastMessageAt),
          blocked: !!r.blockedAt,
        };
      }),
    };
  }

  /** Abre una conversación (y la marca como leída para quien la abre). */
  async conversation(userId: string, id: string) {
    const c = await this.prisma.businessConversation.findUnique({
      where: { id },
      include: {
        business: { select: { id: true, ownerId: true, name: true, slug: true, phone: true, whatsapp: true, verifiedAt: true, responseMinutes: true, category: { select: { slug: true, name: true } } } },
        traveler: { select: { fullName: true } },
      },
    });
    const isOwner = c?.business.ownerId === userId;
    if (!c || (!isOwner && c.travelerId !== userId)) throw new NotFoundException('Conversación no encontrada');
    const messages = await this.prisma.businessMessage.findMany({
      where: { conversationId: id }, orderBy: { createdAt: 'desc' }, take: THREAD_LIMIT,
      select: { id: true, body: true, fromOwner: true, hasLink: true, createdAt: true },
    });
    await this.prisma.businessConversation.update({ where: { id }, data: isOwner ? { ownerReadAt: new Date() } : { travelerReadAt: new Date() } });
    // Para el dueño: ¿este viajero tiene reservas de hospedaje con el negocio? (contexto para responder)
    const stays = isOwner
      ? await this.prisma.lodgingBooking.findMany({
          where: { businessId: c.businessId, userId: c.travelerId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
          orderBy: { checkIn: 'desc' }, take: 3, select: { code: true, checkIn: true, checkOut: true, status: true },
        })
      : [];
    return {
      id: c.id,
      role: isOwner ? 'negocio' : 'viajero',
      blocked: !!c.blockedAt,
      business: {
        name: c.business.name, slug: c.business.slug, categoryName: c.business.category.name, categorySlug: c.business.category.slug,
        verified: !!c.business.verifiedAt, responseMinutes: c.business.responseMinutes,
      },
      counterpart: isOwner ? nombrePublico(c.traveler.fullName) : c.business.name,
      stays: stays.map((s) => ({ code: s.code, checkIn: s.checkIn.toISOString().slice(0, 10), checkOut: s.checkOut.toISOString().slice(0, 10), status: s.status })),
      messages: messages.reverse().map((m) => ({
        id: m.id, body: m.body, hasLink: m.hasLink, createdAt: m.createdAt.toISOString(),
        mine: isOwner ? m.fromOwner : !m.fromOwner,
      })),
    };
  }

  /** Conversación existente entre el viajero y el negocio (para el botón "Ver conversación"). */
  async conversationWith(userId: string, businessId: string) {
    const c = await this.prisma.businessConversation.findUnique({ where: { businessId_travelerId: { businessId, travelerId: userId } }, select: { id: true } });
    return { id: c?.id ?? null };
  }

  async unreadCount(userId: string) {
    const [r] = await this.prisma.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(*) AS n
      FROM business_conversations c
      JOIN businesses b ON b.id = c.business_id
      WHERE c.last_message_preview <> ''
        AND (
          (c.traveler_id = ${userId}::uuid AND (c.traveler_read_at IS NULL OR c.traveler_read_at < c.last_message_at))
          OR (b.owner_id = ${userId}::uuid AND (c.owner_read_at IS NULL OR c.owner_read_at < c.last_message_at))
        )`;
    return { unread: Number(r?.n ?? 0) };
  }

  async setBlocked(actor: Pick<AuthUser, 'id'>, id: string, blocked: boolean) {
    const c = await this.prisma.businessConversation.findUnique({ where: { id }, select: { id: true, business: { select: { ownerId: true } } } });
    if (!c || c.business.ownerId !== actor.id) throw new NotFoundException('Conversación no encontrada');
    await this.prisma.businessConversation.update({ where: { id }, data: { blockedAt: blocked ? new Date() : null } });
    await this.audit.log({ actorId: actor.id, action: blocked ? 'BUSINESS_CONVERSATION_BLOCKED' : 'BUSINESS_CONVERSATION_UNBLOCKED', entityType: 'BusinessConversation', entityId: id });
    return { blocked };
  }

  // ======================================================= Tiempo de respuesta
  /**
   * Últimos 90 días: % de conversaciones respondidas en 24 h y mediana (minutos) de la primera respuesta.
   * Con menos de MIN_FOR_METRICS conversaciones no se publica (null).
   */
  async recalcResponse(businessId: string, tx: Prisma.TransactionClient = this.prisma) {
    const [r] = await tx.$queryRaw<Array<{ total: bigint; a_tiempo: bigint; mediana: number | null }>>`
      SELECT count(*) AS total,
             count(*) FILTER (WHERE first_owner_reply_at IS NOT NULL AND first_owner_reply_at - first_traveler_message_at <= interval '24 hours') AS a_tiempo,
             percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_owner_reply_at - first_traveler_message_at) / 60)
               FILTER (WHERE first_owner_reply_at IS NOT NULL) AS mediana
      FROM business_conversations
      WHERE business_id = ${businessId}::uuid
        AND first_traveler_message_at >= now() - interval '90 days'
        -- Las que aún no cumplen 24 h sin respuesta no cuentan en contra todavía.
        AND (first_owner_reply_at IS NOT NULL OR first_traveler_message_at <= now() - interval '24 hours')`;
    const total = Number(r?.total ?? 0);
    const enough = total >= MIN_FOR_METRICS;
    await tx.business.update({
      where: { id: businessId },
      data: {
        responseRate: enough ? Math.round((Number(r!.a_tiempo) / total) * 100) : null,
        responseMinutes: enough && r!.mediana != null ? Math.round(r!.mediana) : null,
      },
    });
  }

  /** Trabajo diario: recalcula para negocios con conversaciones recientes (las sin respuesta envejecen). */
  async recalcAllResponses() {
    const rows = await this.prisma.$queryRaw<Array<{ business_id: string }>>`
      SELECT DISTINCT business_id FROM business_conversations WHERE first_traveler_message_at >= now() - interval '91 days'`;
    for (const r of rows) await this.recalcResponse(r.business_id);
    return rows.length;
  }

  // ============================================================ Verificación
  private async ownBusiness(userId: string, businessId: string) {
    const b = await this.prisma.business.findFirst({ where: { id: businessId, ownerId: userId }, select: { id: true, name: true, verifiedAt: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado');
    return b;
  }

  async myVerification(userId: string, businessId: string) {
    const b = await this.ownBusiness(userId, businessId);
    const docs = await this.prisma.businessVerificationDoc.findMany({
      where: { businessId }, orderBy: { createdAt: 'desc' }, take: 20,
      select: { id: true, type: true, originalName: true, status: true, reviewNotes: true, createdAt: true },
    });
    return { verified: !!b.verifiedAt, verifiedAt: b.verifiedAt?.toISOString() ?? null, docs: docs.map((d) => ({ ...d, createdAt: d.createdAt.toISOString() })) };
  }

  async uploadVerificationDoc(userId: string, businessId: string, type: BusinessVerificationDocType, file: Express.Multer.File | undefined) {
    const b = await this.ownBusiness(userId, businessId);
    const pending = await this.prisma.businessVerificationDoc.count({ where: { businessId, status: 'PENDING' } });
    if (pending >= MAX_PENDING_DOCS) throw new ConflictException('Ya tienes documentos en revisión. Espera la respuesta antes de subir más.');
    const detected = validateUpload(file, 'document');
    const key = `private/business-verification/${businessId}/${randomUUID()}.${detected.ext}`;
    const content = detected.mime === 'application/pdf' ? file!.buffer : await sanitizeImage(file!.buffer, detected.mime);
    const stored = await this.storage.put(key, content);
    try {
      const doc = await this.prisma.businessVerificationDoc.create({
        data: {
          businessId, type, storageKey: key, mimeType: detected.mime, sizeBytes: content.length, sha256: stored.sha256,
          originalName: (file!.originalname || 'documento').replace(/[^\w.\- ]/g, '_').slice(0, 200),
        },
        select: { id: true, status: true },
      });
      await this.notifications.notifyAdmins({ type: 'BUSINESS_VERIFICATION', title: 'Negocio por verificar', body: `${b.name}: ${VERIFICATION_DOC_LABELS[type]}`, link: '/admin/negocios/verificacion' });
      return doc;
    } catch (e) {
      await this.storage.delete(key);
      throw e;
    }
  }

  async ownerDocFile(userId: string, businessId: string, docId: string) {
    await this.ownBusiness(userId, businessId);
    const doc = await this.prisma.businessVerificationDoc.findFirst({ where: { id: docId, businessId } });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    return { doc, data: await this.storage.get(doc.storageKey) };
  }

  async adminVerifications(q: z.output<typeof adminVerificationListSchema>) {
    const where: Prisma.BusinessVerificationDocWhereInput = { status: q.status };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.businessVerificationDoc.count({ where }),
      this.prisma.businessVerificationDoc.findMany({
        where, orderBy: { createdAt: q.status === 'PENDING' ? 'asc' : 'desc' }, ...pageArgs(q.page, PAGE),
        select: {
          id: true, type: true, originalName: true, mimeType: true, sizeBytes: true, status: true, reviewNotes: true, createdAt: true, reviewedAt: true,
          business: { select: { id: true, name: true, slug: true, address: true, phone: true, verifiedAt: true, owner: { select: { fullName: true } }, destination: { select: { name: true } } } },
        },
      }),
    ]);
    return {
      total, page: q.page, pageSize: PAGE,
      items: rows.map((r) => ({
        ...r, createdAt: r.createdAt.toISOString(), reviewedAt: r.reviewedAt?.toISOString() ?? null,
        business: { ...r.business, verifiedAt: r.business.verifiedAt?.toISOString() ?? null },
      })),
    };
  }

  async adminDocFile(actor: Actor, id: string) {
    const doc = await this.prisma.businessVerificationDoc.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    await this.audit.log({ actorId: actor.id, action: 'BUSINESS_VERIFICATION_DOC_ACCESSED', entityType: 'BusinessVerificationDoc', entityId: id });
    return { doc, data: await this.storage.get(doc.storageKey) };
  }

  async reviewVerification(actor: Actor, id: string, input: z.output<typeof verificationReviewSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const doc = await tx.businessVerificationDoc.findUnique({ where: { id }, include: { business: { select: { id: true, name: true, slug: true, ownerId: true, rntNumber: true } } } });
      if (!doc) throw new NotFoundException('Documento no encontrado');
      if (doc.status !== 'PENDING') throw new ConflictException('Este documento ya fue revisado');
      const now = new Date();
      await tx.businessVerificationDoc.update({ where: { id }, data: { status: input.decision, reviewNotes: input.notes ?? null, reviewedById: actor.id, reviewedAt: now } });
      // Un certificado de RNT verificado (y con número registrado) habilita además la venta de habitaciones.
      const rntOk = input.decision === 'VERIFIED' && doc.type === 'RNT' && !!doc.business.rntNumber;
      if (input.decision === 'VERIFIED') await tx.business.update({ where: { id: doc.businessId }, data: { verifiedAt: now, ...(rntOk ? { rntVerifiedAt: now } : {}) } });
      await this.audit.log({ actorId: actor.id, action: `BUSINESS_VERIFICATION_${input.decision}`, entityType: 'Business', entityId: doc.businessId, metadata: { docId: id, type: doc.type } }, tx);
      await this.notifications.notify({
        userId: doc.business.ownerId,
        type: 'BUSINESS_VERIFICATION',
        title: input.decision === 'VERIFIED' ? `${doc.business.name} ya es un negocio verificado` : `No pudimos verificar ${doc.business.name}`,
        body: input.decision === 'VERIFIED' ? `Tu ficha ahora muestra el sello de verificado.${rntOk ? ' Tu RNT quedó verificado: ya puedes recibir reservas de hospedaje.' : ''}` : (input.notes ?? 'Revisa el documento y vuelve a subirlo.'),
        link: `/cuenta/negocios/${doc.businessId}/verificacion`,
      }, tx);
      return { status: input.decision };
    });
  }

  /** Quita el sello (p. ej. tras un reporte confirmado o un documento vencido). */
  async revokeVerification(actor: Actor, businessId: string, reason: string) {
    const b = await this.prisma.business.findUnique({ where: { id: businessId }, select: { id: true, verifiedAt: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado');
    if (!b.verifiedAt) return { verified: false };
    // Al quitar el sello también se suspende la venta de habitaciones hasta volver a verificar el RNT.
    await this.prisma.business.update({ where: { id: businessId }, data: { verifiedAt: null, rntVerifiedAt: null } });
    await this.audit.log({ actorId: actor.id, action: 'BUSINESS_VERIFICATION_REVOKED', entityType: 'Business', entityId: businessId, metadata: { reason } });
    return { verified: false };
  }

  // ================================================================ Reportes
  async report(user: Viewer, businessId: string, input: z.output<typeof reportCreateSchema>) {
    if (!user.emailVerified) throw new ForbiddenException('Verifica tu correo para enviar reportes');
    const b = await this.prisma.business.findUnique({ where: { id: businessId }, select: { id: true, ownerId: true, name: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado');
    if (b.ownerId === user.id) throw new ForbiddenException('No puedes reportar tu propio negocio');
    try {
      const r = await this.prisma.businessReport.create({ data: { businessId, reporterId: user.id, reason: input.reason, details: input.details }, select: { id: true } });
      await this.notifications.notifyAdmins({ type: 'BUSINESS_REPORT', title: `Reporte: ${b.name}`, body: REPORT_REASON_LABELS[input.reason], link: '/admin/negocios/reportes' });
      return r;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Ya tienes un reporte abierto sobre este negocio. Lo estamos revisando.');
      throw e;
    }
  }

  async adminReports(q: z.output<typeof adminReportListSchema>) {
    const where: Prisma.BusinessReportWhereInput = { status: q.status };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.businessReport.count({ where }),
      this.prisma.businessReport.findMany({
        where, orderBy: { createdAt: q.status === 'OPEN' ? 'asc' : 'desc' }, ...pageArgs(q.page, PAGE),
        select: {
          id: true, reason: true, details: true, status: true, resolutionNote: true, createdAt: true, resolvedAt: true,
          business: { select: { id: true, name: true, slug: true, status: true, verifiedAt: true } },
          reporter: { select: { fullName: true, email: true } },
        },
      }),
    ]);
    // Cuántos reportes abiertos acumula cada negocio (ayuda a priorizar).
    const ids = [...new Set(rows.map((r) => r.business.id))];
    const counts = ids.length
      ? await this.prisma.businessReport.groupBy({ by: ['businessId'], where: { businessId: { in: ids }, status: 'OPEN' }, _count: true })
      : [];
    const openBy = new Map(counts.map((c) => [c.businessId, c._count]));
    return {
      total, page: q.page, pageSize: PAGE,
      items: rows.map((r) => ({
        ...r, createdAt: r.createdAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null,
        business: { ...r.business, verified: !!r.business.verifiedAt, openReports: openBy.get(r.business.id) ?? 0 },
      })),
    };
  }

  async resolveReport(actor: Actor, id: string, input: z.output<typeof reportResolveSchema>) {
    const r = await this.prisma.businessReport.findUnique({ where: { id }, select: { id: true, status: true, reporterId: true, businessId: true, business: { select: { name: true } } } });
    if (!r) throw new NotFoundException('Reporte no encontrado');
    if (r.status !== 'OPEN') throw new ConflictException('Este reporte ya fue atendido');
    await this.prisma.$transaction(async (tx) => {
      await tx.businessReport.update({ where: { id }, data: { status: input.status, resolutionNote: input.note, resolvedById: actor.id, resolvedAt: new Date() } });
      await this.audit.log({ actorId: actor.id, action: `BUSINESS_REPORT_${input.status}`, entityType: 'Business', entityId: r.businessId, metadata: { reportId: id } }, tx);
      await this.notifications.notify({ userId: r.reporterId, type: 'BUSINESS_REPORT', title: `Revisamos tu reporte sobre ${r.business.name}`, body: input.note, link: `/negocios` }, tx);
    });
    return { status: input.status };
  }
}
