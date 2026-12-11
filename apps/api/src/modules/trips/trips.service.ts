import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { TRIP_ITEM_CON_FICHA, TRIP_MAX_ITEMS, TRIP_MAX_PLANES, tripCreateSchema, tripItemCreateSchema, tripItemUpdateSchema, tripUpdateSchema } from '@travelcol/contracts';
import { PrismaService } from '../../common/prisma.service';
import { PUBLISHABLE } from '../businesses/businesses.service';

type CrearPlan = z.output<typeof tripCreateSchema>;
type EditarPlan = z.output<typeof tripUpdateSchema>;
type CrearParada = z.output<typeof tripItemCreateSchema>;
type EditarParada = z.output<typeof tripItemUpdateSchema>;

const ITEMS_ORDENADOS = { orderBy: [{ day: 'asc' as const }, { position: 'asc' as const }] };
const aFecha = (ymd: string) => new Date(`${ymd}T00:00:00.000Z`);
const aYmd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/**
 * Planificador de viaje. Cada plan es privado de su dueño: todas las consultas filtran por userId,
 * así que el id de otro usuario responde 404 (no revela que exista).
 */
@Injectable()
export class TripsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const planes = await this.prisma.tripPlan.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { items: true } } },
    });
    return planes.map((p) => ({ id: p.id, title: p.title, destinationSlug: p.destinationSlug, startDate: aYmd(p.startDate), days: p.days, itemCount: p._count.items, updatedAt: p.updatedAt }));
  }

  async create(userId: string, body: CrearPlan) {
    if ((await this.prisma.tripPlan.count({ where: { userId } })) >= TRIP_MAX_PLANES) {
      throw new ConflictException({ code: 'TRIP_LIMIT', message: `Puedes tener hasta ${TRIP_MAX_PLANES} planes de viaje. Borra uno que ya no uses.` });
    }
    if (body.destination && !(await this.prisma.destination.findUnique({ where: { slug: body.destination }, select: { id: true } }))) {
      throw new BadRequestException({ code: 'DESTINATION_NOT_FOUND', message: 'Ese municipio no existe.' });
    }
    const p = await this.prisma.tripPlan.create({
      data: { userId, title: body.title, destinationSlug: body.destination ?? null, startDate: body.startDate ? aFecha(body.startDate) : null, days: body.days },
    });
    return this.get(userId, p.id);
  }

  async get(userId: string, id: string) {
    const p = await this.prisma.tripPlan.findFirst({ where: { id, userId }, include: { items: ITEMS_ORDENADOS } });
    if (!p) throw new NotFoundException('Plan de viaje no encontrado');
    return {
      id: p.id,
      title: p.title,
      destinationSlug: p.destinationSlug,
      startDate: aYmd(p.startDate),
      days: p.days,
      notes: p.notes,
      updatedAt: p.updatedAt,
      items: p.items.map((i) => ({ id: i.id, day: i.day, position: i.position, kind: i.kind, refSlug: i.refSlug, title: i.title, time: i.time, note: i.note })),
    };
  }

  async update(userId: string, id: string, body: EditarPlan) {
    const p = await this.prisma.tripPlan.findFirst({ where: { id, userId }, select: { id: true, days: true } });
    if (!p) throw new NotFoundException('Plan de viaje no encontrado');
    await this.prisma.$transaction(async (tx) => {
      if (body.days !== undefined && body.days < p.days) {
        // Las paradas de los días que se quitan pasan al final del último día que queda.
        const sobran = await tx.tripPlanItem.findMany({ where: { planId: id, day: { gt: body.days } }, ...ITEMS_ORDENADOS });
        let pos = (await tx.tripPlanItem.aggregate({ where: { planId: id, day: body.days }, _max: { position: true } }))._max.position ?? -1;
        for (const it of sobran) await tx.tripPlanItem.update({ where: { id: it.id }, data: { day: body.days, position: ++pos } });
      }
      await tx.tripPlan.update({
        where: { id },
        data: {
          title: body.title,
          days: body.days,
          notes: body.notes === undefined ? undefined : body.notes || null,
          startDate: body.startDate === undefined ? undefined : body.startDate ? aFecha(body.startDate) : null,
        },
      });
    });
    return this.get(userId, id);
  }

  async remove(userId: string, id: string) {
    const { count } = await this.prisma.tripPlan.deleteMany({ where: { id, userId } });
    if (!count) throw new NotFoundException('Plan de viaje no encontrado');
    return { ok: true };
  }

  /** Título de la ficha pública (solo publicadas). Así el cliente no puede poner un título falso a una ficha. */
  private async tituloFicha(kind: CrearParada['kind'], ref: string) {
    if (kind === 'EXPERIENCE') return (await this.prisma.tourismService.findFirst({ where: { slug: ref, status: 'PUBLISHED' }, select: { title: true } }))?.title;
    if (kind === 'BUSINESS') return (await this.prisma.business.findFirst({ where: { slug: ref, ...PUBLISHABLE }, select: { name: true } }))?.name;
    if (kind === 'EVENT') return (await this.prisma.event.findFirst({ where: { slug: ref, status: 'PUBLISHED' }, select: { title: true } }))?.title;
    return undefined;
  }

  async addItem(userId: string, id: string, body: CrearParada) {
    const p = await this.prisma.tripPlan.findFirst({ where: { id, userId }, select: { id: true, days: true, _count: { select: { items: true } } } });
    if (!p) throw new NotFoundException('Plan de viaje no encontrado');
    if (body.day > p.days) throw new BadRequestException({ code: 'DAY_OUT_OF_RANGE', message: `Este plan tiene ${p.days} días.` });
    if (p._count.items >= TRIP_MAX_ITEMS) throw new ConflictException({ code: 'TRIP_ITEMS_LIMIT', message: `Un plan admite hasta ${TRIP_MAX_ITEMS} paradas.` });
    let title = body.title;
    let refSlug: string | null = null;
    if (TRIP_ITEM_CON_FICHA.includes(body.kind)) {
      title = await this.tituloFicha(body.kind, body.ref!);
      if (!title) throw new NotFoundException('Esa ficha no existe o no está publicada');
      refSlug = body.ref!;
    }
    await this.prisma.$transaction(async (tx) => {
      const max = (await tx.tripPlanItem.aggregate({ where: { planId: id, day: body.day }, _max: { position: true } }))._max.position ?? -1;
      await tx.tripPlanItem.create({ data: { planId: id, day: body.day, position: max + 1, kind: body.kind, refSlug, title: title!, time: body.time ?? null, note: body.note ?? null } });
      await tx.tripPlan.update({ where: { id }, data: { updatedAt: new Date() } });
    });
    return this.get(userId, id);
  }

  async updateItem(userId: string, id: string, itemId: string, body: EditarParada) {
    const it = await this.prisma.tripPlanItem.findFirst({ where: { id: itemId, planId: id, plan: { userId } }, include: { plan: { select: { days: true } } } });
    if (!it) throw new NotFoundException('Parada no encontrada');
    if (body.day !== undefined && body.day > it.plan.days) throw new BadRequestException({ code: 'DAY_OUT_OF_RANGE', message: `Este plan tiene ${it.plan.days} días.` });
    await this.prisma.$transaction(async (tx) => {
      const data: { time?: string | null; note?: string | null; day?: number; position?: number } = {};
      if (body.time !== undefined) data.time = body.time;
      if (body.note !== undefined) data.note = body.note || null;
      if (body.day !== undefined && body.day !== it.day) {
        const max = (await tx.tripPlanItem.aggregate({ where: { planId: id, day: body.day }, _max: { position: true } }))._max.position ?? -1;
        data.day = body.day;
        data.position = max + 1;
      } else if (body.move) {
        const vecino = await tx.tripPlanItem.findFirst({
          where: { planId: id, day: it.day, position: body.move === 'up' ? { lt: it.position } : { gt: it.position } },
          orderBy: { position: body.move === 'up' ? 'desc' : 'asc' },
        });
        if (vecino) {
          await tx.tripPlanItem.update({ where: { id: vecino.id }, data: { position: it.position } });
          data.position = vecino.position;
        }
      }
      await tx.tripPlanItem.update({ where: { id: itemId }, data });
      await tx.tripPlan.update({ where: { id }, data: { updatedAt: new Date() } });
    });
    return this.get(userId, id);
  }

  async removeItem(userId: string, id: string, itemId: string) {
    const { count } = await this.prisma.tripPlanItem.deleteMany({ where: { id: itemId, planId: id, plan: { userId } } });
    if (!count) throw new NotFoundException('Parada no encontrada');
    return this.get(userId, id);
  }
}
