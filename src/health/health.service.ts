import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);
  constructor(private readonly prisma: PrismaService) {}

  async checkHealth() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', db: 'ok' };
    } catch (error: any) {
      this.logger.error(
        'DB health check failed',
        error?.message ?? String(error),
      );
      return {
        status: 'error',
        db: 'down',
        message: error?.message ?? String(error),
      };
    }
  }
}
