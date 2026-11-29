import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { LedgerReportResponse } from '@ledgerx/shared';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { LedgerService } from './ledger.service';

@ApiTags('ledger')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/ledger')
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Get()
  @RequirePermissions('ledger:read')
  @ApiOperation({ summary: 'Get General Ledger movements and running balance for an account' })
  @ApiQuery({ name: 'accountId', required: true })
  @ApiQuery({ name: 'fromDate', required: false })
  @ApiQuery({ name: 'toDate', required: false })
  getAccountLedger(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('accountId') accountId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ): Promise<LedgerReportResponse> {
    return this.ledgerService.getAccountLedger(
      organisationId,
      entityId,
      accountId,
      fromDate,
      toDate,
    );
  }
}
