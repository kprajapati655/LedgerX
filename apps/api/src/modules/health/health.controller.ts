import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { HealthStatus } from '@ledgerx/shared';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check LedgerX API service health' })
  @ApiOkResponse({ description: 'Service is operational' })
  getHealth(): HealthStatus {
    return {
      status: 'ok',
      service: 'ledgerx-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    };
  }
}
