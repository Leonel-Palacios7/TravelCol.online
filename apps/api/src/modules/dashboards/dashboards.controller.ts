import { Controller, ForbiddenException, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../../common/zod';
import { PrismaService } from '../../common/prisma.service';
import { MovementsService, movementsQuerySchema } from './movements.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../common/auth.decorators';
import { DashboardsService } from './dashboards.service';

/** Paneles de control por rol. La autorización se aplica aquí, no en la interfaz. */
@ApiTags('Paneles')
@Controller('dashboards')
export class DashboardsController {
  constructor(
    private readonly dashboards: DashboardsService,
    private readonly movements: MovementsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Módulo «Pagos»: todos los movimientos de dinero en una sola lista, con filtros por tipo,
   * municipio, estado, fechas y texto. Cada rol ve solo lo suyo; la administración y soporte, todo.
   */
  @Get('movements')
  @ApiOperation({ summary: 'Pagos unificados (experiencias, hospedaje, cuotas y reembolsos) con filtros' })
  async movementsList(@CurrentUser() u: AuthUser, @Query(new ZodPipe(movementsQuerySchema)) q: z.output<typeof movementsQuerySchema>) {
    if (u.role === 'ADMIN' || u.role === 'SUPPORT') return this.movements.list({ kind: 'admin' }, q);
    if (u.role === 'PROVIDER' && q.vista === 'ventas') {
      const p = await this.prisma.providerProfile.findUnique({ where: { userId: u.id }, select: { id: true } });
      if (!p) throw new ForbiddenException('No tienes perfil de proveedor');
      return this.movements.list({ kind: 'provider', providerId: p.id }, q);
    }
    if (q.vista === 'ventas') return this.movements.list({ kind: 'owner', userId: u.id }, q);
    return this.movements.list({ kind: 'traveler', userId: u.id }, q);
  }

  @Roles('ADMIN')
  @Get('admin')
  @ApiOperation({ summary: 'Panel de administración: ventas, ingresos, suscripciones y pendientes' })
  admin() {
    return this.dashboards.admin();
  }

  @Roles('ADMIN', 'SUPPORT')
  @Get('support')
  @ApiOperation({ summary: 'Panel de soporte: PQR, colas de moderación y reportes' })
  support() {
    return this.dashboards.support();
  }

  @Roles('PROVIDER')
  @Get('provider')
  @ApiOperation({ summary: 'Panel del proveedor de experiencias' })
  provider(@CurrentUser() u: AuthUser) {
    return this.dashboards.provider(u.id);
  }

  @Get('business')
  @ApiOperation({ summary: 'Panel del dueño de negocio (sus comercios y hospedaje)' })
  business(@CurrentUser() u: AuthUser) {
    return this.dashboards.business(u.id);
  }

  @Get('traveler')
  @ApiOperation({ summary: 'Panel del viajero: próximos planes, gastos y pendientes' })
  traveler(@CurrentUser() u: AuthUser) {
    return this.dashboards.traveler(u.id);
  }
}
