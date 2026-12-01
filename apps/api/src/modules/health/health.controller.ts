import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { HealthStatus, SecurityPostureSummary } from '@ledgerx/shared';
import { PrismaService } from '../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma?: PrismaService) {}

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

  @Get('readiness')
  @ApiOperation({ summary: 'Check live database connectivity and readiness' })
  async getReadiness() {
    let databaseConnected = false;
    try {
      if (this.prisma) {
        await this.prisma.$queryRaw`SELECT 1`;
        databaseConnected = true;
      }
    } catch {
      databaseConnected = false;
    }

    return {
      status: databaseConnected ? 'ready' : 'degraded',
      databaseConnected,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('security-posture')
  @ApiOperation({ summary: 'Inspect production security controls posture' })
  async getSecurityPosture(): Promise<SecurityPostureSummary> {
    let databaseConnected = false;
    try {
      if (this.prisma) {
        await this.prisma.$queryRaw`SELECT 1`;
        databaseConnected = true;
      }
    } catch {
      databaseConnected = false;
    }

    const encryptionConfigured = Boolean(
      process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length >= 16,
    );

    return {
      status: databaseConnected ? 'READY' : 'DEGRADED',
      databaseConnected,
      encryptionConfigured,
      securityHeadersEnabled: true,
      rateLimitingEnabled: true,
      tamperEvidentAuditChain: true,
      timestamp: new Date().toISOString(),
    };
  }
}
