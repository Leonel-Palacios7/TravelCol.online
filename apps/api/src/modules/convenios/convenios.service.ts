import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import { todayInBogota, type agreementCreateSchema } from '@travelcol/contracts';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { humanCode, randomToken } from '../../common/crypto';

const DIA_MS = 86_400_000;
const fechaDb = (d: string) => new Date(`${d}T00:00:00Z`);
const ymd = (d: Date) => d.toISOString().slice(0, 10);

const agreementSelect = {
  id: true, code: true, kind: true, entityName: true, contactName: true, contactEmail: true, sponsorName: true, sponsorUrl: true,
  startsAt: true, endsAt: true, valueCop: true, notes: true, reportToken: true, status: true, createdAt: true,
  destination: { select: { slug: true, name: true } },
} as const;

/** Convenios con alcaldías: licencia anual con informe privado de visitas, o patrocinio visible en la guía. */
@Injectable()
export class ConveniosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private vigente(now: Date) {
    const hoy = fechaDb(todayInBogota(now));
    return { status: 'ACTIVE' as const, startsAt: { lte: hoy }, endsAt: { gte: hoy } };
  }

  async list() {
    const rows = await this.prisma.municipalAgreement.findMany({ select: agreementSelect, orderBy: [{ status: 'asc' }, { endsAt: 'desc' }], take: 200 });
    return rows.map((r) => ({ ...r, startsAt: ymd(r.startsAt), endsAt: ymd(r.endsAt) }));
  }

  async create(actorId: string, input: z.output<typeof agreementCreateSchema>) {
    const d = await this.prisma.destination.findUnique({ where: { slug: input.destination }, select: { id: true } });
    if (!d) throw new NotFoundException('Municipio no encontrado');
    const row = await this.prisma.municipalAgreement.create({
      data: {
        code: `CV-${humanCode(6)}`, kind: input.kind, destinationId: d.id, entityName: input.entityName,
        contactName: input.contactName ?? null, contactEmail: input.contactEmail ?? null,
        sponsorName: input.sponsorName ?? null, sponsorUrl: input.sponsorUrl ?? null,
        startsAt: fechaDb(input.startsAt), endsAt: fechaDb(input.endsAt), valueCop: input.valueCop ?? null, notes: input.notes ?? null,
        // Solo la licencia trae informe; el enlace es secreto (quien lo tenga ve cifras agregadas, nunca datos de personas).
        reportToken: input.kind === 'LICENCIA' ? randomToken(24) : null,
        createdById: actorId,
      },
      select: agreementSelect,
    });
    await this.audit.log({ actorId, action: 'AGREEMENT_CREATED', entityType: 'MunicipalAgreement', entityId: row.id, metadata: { code: row.code, kind: row.kind, destination: input.destination } });
    return { ...row, startsAt: ymd(row.startsAt), endsAt: ymd(row.endsAt) };
  }

  async cancel(actorId: string, id: string, reason: string) {
    const r = await this.prisma.municipalAgreement.updateMany({ where: { id, status: 'ACTIVE' }, data: { status: 'CANCELLED', reportToken: null } });
    if (r.count === 0) throw new ConflictException('Este convenio ya no está activo');
    await this.audit.log({ actorId, action: 'AGREEMENT_CANCELLED', entityType: 'MunicipalAgreement', entityId: id, metadata: { reason } });
    return { ok: true };
  }

  /** Patrocinadores vigentes de un municipio («Con el apoyo de…»). */
  async patrocinios(destination: string, now = new Date()) {
    return this.prisma.municipalAgreement.findMany({
      where: { kind: 'PATROCINIO', destination: { slug: destination }, ...this.vigente(now) },
      select: { sponsorName: true, sponsorUrl: true }, orderBy: { createdAt: 'asc' }, take: 3,
    });
  }

  /** Informe privado de una licencia: solo cifras agregadas del municipio, sin datos de personas. */
  async informe(token: string, dias: number, now = new Date()) {
    const c = await this.prisma.municipalAgreement.findFirst({
      where: { reportToken: token, kind: 'LICENCIA', status: 'ACTIVE' },
      select: { entityName: true, startsAt: true, endsAt: true, destinationId: true, destination: { select: { slug: true, name: true } } },
    });
    if (!c || c.endsAt.getTime() + DIA_MS < now.getTime()) throw new NotFoundException('Informe no disponible');
    const hasta = fechaDb(todayInBogota(now));
    const desde = new Date(hasta.getTime() - (dias - 1) * DIA_MS);
    const negocio = { destinationId: c.destinationId };
    const [porDia, totales, top, negociosActivos, eventos] = await Promise.all([
      this.prisma.businessStatDay.groupBy({ by: ['day'], where: { day: { gte: desde }, business: negocio }, _sum: { views: true }, orderBy: { day: 'asc' } }),
      this.prisma.businessStatDay.aggregate({ where: { day: { gte: desde }, business: negocio }, _sum: { views: true, whatsapp: true, calls: true, directions: true, website: true } }),
      this.prisma.businessStatDay.groupBy({ by: ['businessId'], where: { day: { gte: desde }, business: negocio }, _sum: { views: true }, orderBy: { _sum: { views: 'desc' } }, take: 10 }),
      this.prisma.business.count({ where: { ...negocio, status: 'ACTIVE' } }),
      this.prisma.event.findMany({
        where: { destinationId: c.destinationId, status: 'PUBLISHED', startsAt: { gte: desde } },
        select: { title: true, slug: true, startsAt: true }, orderBy: { startsAt: 'asc' }, take: 30,
      }),
    ]);
    const nombres = new Map((await this.prisma.business.findMany({ where: { id: { in: top.map((t) => t.businessId) } }, select: { id: true, name: true, slug: true } })).map((b) => [b.id, b]));
    const vistasPorDia = new Map(porDia.map((p) => [ymd(p.day), p._sum.views ?? 0]));
    return {
      entidad: c.entityName,
      municipio: c.destination,
      vigencia: { desde: ymd(c.startsAt), hasta: ymd(c.endsAt) },
      periodo: { dias, desde: ymd(desde), hasta: ymd(hasta) },
      negociosActivos,
      visitas: Array.from({ length: dias }, (_, i) => { const d = ymd(new Date(desde.getTime() + i * DIA_MS)); return { dia: d, vistas: vistasPorDia.get(d) ?? 0 }; }),
      contactos: { whatsapp: totales._sum.whatsapp ?? 0, llamadas: totales._sum.calls ?? 0, comoLlegar: totales._sum.directions ?? 0, web: totales._sum.website ?? 0 },
      totalVistas: totales._sum.views ?? 0,
      masVistos: top.map((t) => ({ nombre: nombres.get(t.businessId)?.name ?? '—', slug: nombres.get(t.businessId)?.slug ?? null, vistas: t._sum.views ?? 0 })),
      eventos: eventos.map((e) => ({ ...e, startsAt: e.startsAt.toISOString() })),
    };
  }
}
