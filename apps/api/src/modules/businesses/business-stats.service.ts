import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { PUBLISHABLE } from './businesses.service';

export const STAT_KINDS = ['view', 'whatsapp', 'call', 'directions', 'website'] as const;
export type StatKind = (typeof STAT_KINDS)[number];
const COLUMN: Record<StatKind, 'views' | 'whatsapp' | 'calls' | 'directions' | 'website'> = {
  view: 'views', whatsapp: 'whatsapp', call: 'calls', directions: 'directions', website: 'website',
};

/** Día en hora de Colombia (UTC−5, sin horario de verano) como fecha sin hora. */
export function diaColombia(d = new Date()) {
  const local = new Date(d.getTime() - 5 * 3_600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

/**
 * Visitas y clics de las fichas de negocios. Solo cuenta por día (sin IP, cookies ni datos de quien visita).
 * El dueño ve sus números si su plan incluye estadísticas (Destacado y Premium).
 */
@Injectable()
export class BusinessStatsService {
  constructor(private readonly prisma: PrismaService) {}

  async track(slug: string, kind: StatKind) {
    const b = await this.prisma.business.findFirst({ where: { slug, ...PUBLISHABLE }, select: { id: true } });
    if (!b) return { ok: true };
    const col = COLUMN[kind];
    const day = diaColombia();
    await this.prisma.businessStatDay.upsert({
      where: { businessId_day: { businessId: b.id, day } },
      create: { businessId: b.id, day, [col]: 1 },
      update: { [col]: { increment: 1 } },
    });
    return { ok: true };
  }

  /** Últimos `days` días y el periodo anterior del mismo largo, para comparar. */
  async forOwner(ownerId: string, businessId: string, days = 30) {
    const b = await this.prisma.business.findUnique({ where: { id: businessId }, select: { ownerId: true, plan: { select: { statsEnabled: true, name: true } } } });
    if (!b || b.ownerId !== ownerId) throw new NotFoundException('Negocio no encontrado');
    if (!b.plan.statsEnabled) throw new ForbiddenException({ code: 'PLAN_SIN_ESTADISTICAS', message: 'Las estadísticas de visitas y clics vienen con los planes Destacado y Premium.' });
    const hoy = diaColombia();
    const desde = new Date(hoy.getTime() - (days * 2 - 1) * 86_400_000);
    const rows = await this.prisma.businessStatDay.findMany({ where: { businessId, day: { gte: desde } }, orderBy: { day: 'asc' } });
    const corte = new Date(hoy.getTime() - (days - 1) * 86_400_000);
    const vacio = () => ({ views: 0, whatsapp: 0, calls: 0, directions: 0, website: 0 });
    const actual = vacio();
    const anterior = vacio();
    const porDia = new Map<string, ReturnType<typeof vacio>>();
    for (let i = 0; i < days; i++) porDia.set(new Date(corte.getTime() + i * 86_400_000).toISOString().slice(0, 10), vacio());
    for (const r of rows) {
      const destino = r.day >= corte ? actual : anterior;
      for (const k of Object.keys(destino) as Array<keyof typeof destino>) destino[k] += r[k];
      const d = porDia.get(r.day.toISOString().slice(0, 10));
      if (d) for (const k of Object.keys(d) as Array<keyof typeof d>) d[k] += r[k];
    }
    const negocio = await this.resumenNegocio(businessId, corte, desde, days);
    return { days, totals: actual, previous: anterior, daily: [...porDia.entries()].map(([day, v]) => ({ day, ...v })), business: negocio };
  }

  /**
   * Resultados del negocio en el periodo y en el anterior: reservas de hospedaje confirmadas o
   * completadas (por fecha de confirmación), ingresos de esas reservas, favoritos nuevos y reseñas.
   */
  private async resumenNegocio(businessId: string, corte: Date, desde: Date, days: number) {
    // Los días son fechas de Colombia (medianoche UTC del día local); se pasan a instantes reales (+5 h).
    const inicioActual = new Date(corte.getTime() + 5 * 3_600_000);
    const inicioAnterior = new Date(desde.getTime() + 5 * 3_600_000);
    const fin = new Date(inicioActual.getTime() + days * 86_400_000);
    const estados = { in: ['CONFIRMED', 'COMPLETED'] as Array<'CONFIRMED' | 'COMPLETED'> };
    const reservas = (gte: Date, lt: Date) =>
      this.prisma.lodgingBooking.aggregate({ where: { businessId, status: estados, confirmedAt: { gte, lt } }, _count: { _all: true }, _sum: { totalCop: true, nights: true } });
    const favoritos = (gte: Date, lt: Date) => this.prisma.businessFavorite.count({ where: { businessId, createdAt: { gte, lt } } });
    const [rAct, rAnt, fAct, fAnt, resenas, resenasPeriodo] = await Promise.all([
      reservas(inicioActual, fin),
      reservas(inicioAnterior, inicioActual),
      favoritos(inicioActual, fin),
      favoritos(inicioAnterior, inicioActual),
      this.prisma.businessReview.aggregate({ where: { businessId, status: 'PUBLISHED' }, _avg: { rating: true }, _count: { _all: true } }),
      this.prisma.businessReview.count({ where: { businessId, status: 'PUBLISHED', createdAt: { gte: inicioActual, lt: fin } } }),
    ]);
    const forma = (r: typeof rAct, fav: number) => ({ bookings: r._count._all, revenueCop: r._sum.totalCop ?? 0, nights: r._sum.nights ?? 0, favorites: fav });
    return {
      current: { ...forma(rAct, fAct), reviews: resenasPeriodo },
      previous: forma(rAnt, fAnt),
      rating: resenas._avg.rating === null ? null : Math.round(resenas._avg.rating * 10) / 10,
      reviewCount: resenas._count._all,
    };
  }
}
