import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import type { z } from 'zod';
import type { AgencyOrderStatus, agencyOrderCreateSchema, agencyPaySchema, agencyQuoteSchema } from '@travelcol/contracts';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { pageArgs } from '../../common/pagination';
import { NotificationsService } from '../notifications/notifications.service';

const ABIERTOS: AgencyOrderStatus[] = ['REQUESTED', 'QUOTED'];
const PAGE = 30;

const orderSelect = {
  id: true, code: true, status: true, notes: true, quoteCop: true, quoteNotes: true, quotedAt: true, paidAt: true,
  paymentMethod: true, paymentReference: true, deliveredAt: true, deliveryNotes: true, cancelledAt: true, cancelReason: true,
  createdAt: true, updatedAt: true,
  service: { select: { slug: true, name: true, nameEn: true, icon: true } },
  business: { select: { id: true, slug: true, name: true } },
} satisfies Prisma.AgencyOrderSelect;

const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;

/** Agencia digital: servicios para negocios que se cotizan por pedido y se pagan fuera de línea. */
@Injectable()
export class AgencyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  services() {
    return this.prisma.agencyService.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { slug: true, name: true, nameEn: true, description: true, descriptionEn: true, includes: true, includesEn: true, icon: true },
    });
  }

  mine(userId: string) {
    return this.prisma.agencyOrder.findMany({ where: { business: { ownerId: userId } }, select: orderSelect, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  private async codigo() {
    for (let i = 0; i < 5; i++) {
      const code = `AG-${randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`;
      if (!(await this.prisma.agencyOrder.findUnique({ where: { code }, select: { id: true } }))) return code;
    }
    throw new ConflictException('No fue posible generar el código del pedido. Inténtalo de nuevo.');
  }

  async create(userId: string, input: z.output<typeof agencyOrderCreateSchema>) {
    const business = await this.prisma.business.findFirst({ where: { id: input.businessId, ownerId: userId }, select: { id: true, name: true } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    const service = await this.prisma.agencyService.findFirst({ where: { slug: input.service, isActive: true }, select: { id: true, name: true } });
    if (!service) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Elige un servicio de la agencia', errors: [{ path: 'service', message: 'Elige un servicio de la lista' }] });
    const abierto = await this.prisma.agencyOrder.findFirst({ where: { businessId: business.id, serviceId: service.id, status: { in: ABIERTOS } }, select: { code: true } });
    if (abierto) throw new ConflictException(`Ya tienes un pedido abierto de este servicio (${abierto.code}).`);
    const order = await this.prisma.agencyOrder.create({
      data: { code: await this.codigo(), businessId: business.id, serviceId: service.id, requestedById: userId, notes: input.notes },
      select: orderSelect,
    });
    await this.audit.log({ actorId: userId, action: 'AGENCY_ORDER_CREATED', entityType: 'AgencyOrder', entityId: order.id, metadata: { code: order.code } });
    await this.notifications.notifyAdmins({ type: 'AGENCY_ORDER_CREATED', title: `Nuevo pedido de agencia ${order.code}`, body: `${business.name} pidió «${service.name}».`, link: '/admin/agencia' });
    return order;
  }

  async cancelMine(userId: string, id: string) {
    const o = await this.prisma.agencyOrder.findFirst({ where: { id, business: { ownerId: userId } }, select: { id: true, code: true } });
    if (!o) throw new NotFoundException('Pedido no encontrado');
    await this.transition(id, ABIERTOS, { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: 'Cancelado por el negocio' }, 'Solo se puede cancelar un pedido que aún no se ha pagado');
    await this.audit.log({ actorId: userId, action: 'AGENCY_ORDER_CANCELLED', entityType: 'AgencyOrder', entityId: id });
    await this.notifications.notifyAdmins({ type: 'AGENCY_ORDER_CANCELLED', title: `Pedido ${o.code} cancelado`, body: 'El negocio canceló el pedido de agencia.', link: '/admin/agencia' });
    return this.prisma.agencyOrder.findUniqueOrThrow({ where: { id }, select: orderSelect });
  }

  async adminList(status: AgencyOrderStatus | undefined, page: number) {
    const where: Prisma.AgencyOrderWhereInput = status ? { status } : {};
    const [items, total] = await Promise.all([
      this.prisma.agencyOrder.findMany({
        where,
        select: { ...orderSelect, requestedBy: { select: { fullName: true, email: true, phone: true } } },
        orderBy: [{ createdAt: 'desc' }],
        ...pageArgs(page, PAGE),
      }),
      this.prisma.agencyOrder.count({ where }),
    ]);
    return { items, total, page, pageSize: PAGE };
  }

  /** Cambia el estado solo si el pedido sigue en uno de los estados esperados (evita dobles clics y carreras). */
  private async transition(id: string, from: AgencyOrderStatus[], data: Prisma.AgencyOrderUpdateManyMutationInput, error: string) {
    const r = await this.prisma.agencyOrder.updateMany({ where: { id, status: { in: from } }, data });
    if (r.count === 0) {
      const existe = await this.prisma.agencyOrder.findUnique({ where: { id }, select: { id: true } });
      if (!existe) throw new NotFoundException('Pedido no encontrado');
      throw new ConflictException(error);
    }
  }

  private async avisar(id: string, type: string, title: (code: string) => string, body: string) {
    const o = await this.prisma.agencyOrder.findUniqueOrThrow({ where: { id }, select: { ...orderSelect, requestedById: true } });
    await this.notifications.notify({ userId: o.requestedById, type, title: title(o.code), body, link: '/cuenta/agencia' });
    const { requestedById: _r, ...rest } = o;
    return rest;
  }

  async quote(adminId: string, id: string, input: z.output<typeof agencyQuoteSchema>) {
    await this.transition(id, ABIERTOS, { status: 'QUOTED', quoteCop: input.quoteCop, quoteNotes: input.quoteNotes ?? null, quotedAt: new Date() }, 'Este pedido ya no se puede cotizar');
    await this.audit.log({ actorId: adminId, action: 'AGENCY_ORDER_QUOTED', entityType: 'AgencyOrder', entityId: id, metadata: { quoteCop: input.quoteCop } });
    return this.avisar(id, 'AGENCY_ORDER_QUOTED', (c) => `Tu cotización ${c} está lista`, `Valor: ${cop(input.quoteCop)}. Revísala en Mi cuenta → Agencia digital; el equipo te contacta para el pago.`);
  }

  async pay(adminId: string, id: string, input: z.output<typeof agencyPaySchema>) {
    await this.transition(id, ['QUOTED'], { status: 'PAID', paidAt: new Date(), paymentMethod: input.method, paymentReference: input.reference }, 'Solo se registra el pago de un pedido cotizado');
    await this.audit.log({ actorId: adminId, action: 'AGENCY_ORDER_PAID', entityType: 'AgencyOrder', entityId: id, metadata: { method: input.method, reference: input.reference } });
    return this.avisar(id, 'AGENCY_ORDER_PAID', (c) => `Recibimos el pago del pedido ${c}`, 'Ya estamos trabajando en tu pedido. Te avisamos cuando esté entregado.');
  }

  async deliver(adminId: string, id: string, notes: string | undefined) {
    await this.transition(id, ['PAID'], { status: 'DELIVERED', deliveredAt: new Date(), deliveryNotes: notes ?? null }, 'Solo se entrega un pedido pagado');
    await this.audit.log({ actorId: adminId, action: 'AGENCY_ORDER_DELIVERED', entityType: 'AgencyOrder', entityId: id });
    return this.avisar(id, 'AGENCY_ORDER_DELIVERED', (c) => `Pedido ${c} entregado`, notes ?? 'Tu pedido de la agencia digital está entregado.');
  }

  async adminCancel(adminId: string, id: string, reason: string) {
    await this.transition(id, ['REQUESTED', 'QUOTED', 'PAID'], { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason }, 'Este pedido ya no se puede cancelar');
    await this.audit.log({ actorId: adminId, action: 'AGENCY_ORDER_CANCELLED', entityType: 'AgencyOrder', entityId: id, metadata: { reason } });
    return this.avisar(id, 'AGENCY_ORDER_CANCELLED', (c) => `Pedido ${c} cancelado`, reason);
  }
}
