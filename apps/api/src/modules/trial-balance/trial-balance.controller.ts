import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { TrialBalanceReportResponse } from '@ledgerx/shared';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { TrialBalanceService } from './trial-balance.service';

@ApiTags('trial-balance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/trial-balance')
export class TrialBalanceController {
  constructor(private readonly trialBalanceService: TrialBalanceService) {}

  @Get()
  @RequirePermissions('ledger:read')
  @ApiOperation({ summary: 'Compute Trial Balance for an entity' })
  @ApiQuery({ name: 'asOfDate', required: false })
  getTrialBalance(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('asOfDate') asOfDate?: string,
  ): Promise<TrialBalanceReportResponse> {
    return this.trialBalanceService.getTrialBalance(
      organisationId,
      entityId,
      asOfDate,
    );
  }
}
