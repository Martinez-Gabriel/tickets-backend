import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private healthService: HealthService) {}
  @Get()
  async checkHealth() {
    const health = await this.healthService.checkHealth();
    if (health && health.db === 'ok') return health;
    throw new ServiceUnavailableException(health);
  }
}
