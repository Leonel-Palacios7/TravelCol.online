import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../common/auth.decorators';
import { DashboardsService } from './dashboards.service';
import { LedgerService, ledgerQuerySchema, type LedgerQuery } from './ledger.service';
import { ApiZodQuery, ZodPipe } from '../../common/zod';

/** Paneles de control por rol. La autorización se aplica aquí, no en la interfaz. */
@ApiTags('Paneles')
@Controller('dashboards')
export class DashboardsController {
  constructor(
    private readonly dashboards: DashboardsService,
    private readonly ledger: LedgerService,
  ) {}

  @Get('payments')
  @ApiOperation({ summary: 'Módulo Pagos: experiencias, hospedaje y planes en un solo listado, con filtros por municipio, tipo, estado y fechas' })
  @ApiZodQuery(ledgerQuerySchema)
  payments(@CurrentUser() u: AuthUser, @Query(new ZodPipe(ledgerQuerySchema)) q: LedgerQuery) {
    return this.ledger.list(u, q);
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
