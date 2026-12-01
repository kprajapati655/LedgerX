import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { CrossStatementReconciliationReport } from '@ledgerx/reporting-core';
import type { ReconciliationRunSummary } from '@ledgerx/shared';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ReconciliationService } from './reconciliation.service';

@ApiTags('reconciliation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/reconciliation')
export class ReconciliationController {
  constructor(private readonly reconciliationService: ReconciliationService) {}

  @Get('live')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Run live cross-statement reconciliation checks' })
  @ApiQuery({ name: 'asOfDate', required: false })
  runLive(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('asOfDate') asOfDate?: string,
  ): Promise<CrossStatementReconciliationReport> {
    return this.reconciliationService.runLive(organisationId, entityId, asOfDate);
  }

  @Post('run')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Execute and persist a reconciliation snapshot' })
  @ApiQuery({ name: 'asOfDate', required: false })
  recordRun(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Query('asOfDate') asOfDate?: string,
  ): Promise<{
    run: ReconciliationRunSummary;
    report: CrossStatementReconciliationReport;
  }> {
    return this.reconciliationService.recordRun(
      organisationId,
      entityId,
      user.id,
      asOfDate,
    );
  }

  @Get('history')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'List historical reconciliation snapshots' })
  listHistory(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<ReconciliationRunSummary[]> {
    return this.reconciliationService.listHistory(organisationId, entityId);
  }
}
