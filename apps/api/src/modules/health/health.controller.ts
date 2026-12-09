import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/auth.decorators';
import { PrismaService } from '../../common/prisma.service';
import { StorageService } from '../storage/storage.service';

@ApiTags('Salud')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  live() {
    return { status: 'ok', uptimeSeconds: Math.round(process.uptime()) };
  }

  @Get('ready')
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'down' });
    }
    const pendingStale = await this.prisma.payment.count({
      where: { status: { in: ['CREATED', 'PENDING'] }, createdAt: { lt: new Date(Date.now() - 2 * 3_600_000) } },
    });
    const storageOk = await this.storage.healthy();
    if (!storageOk) throw new ServiceUnavailableException({ status: 'error', database: 'up', storage: 'down' });
    return { status: 'ok', database: 'up', storage: this.storage.driver, stalePendingPayments: pendingStale };
  }
}
