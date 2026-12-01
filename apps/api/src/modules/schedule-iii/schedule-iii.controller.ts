import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type {
  ScheduleIIIDivision,
  ScheduleIIIStatementPackage,
} from '@ledgerx/reporting-core';
import type {
  CaroClauseAssessmentSummary,
  EntityComplianceProfileSummary,
} from '@ledgerx/shared';
import {
  upsertCaroClauseSchema,
  upsertComplianceProfileSchema,
  type UpsertCaroClauseInput,
  type UpsertComplianceProfileInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ScheduleIiiService } from './schedule-iii.service';

@ApiTags('schedule-iii')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/schedule-iii')
export class ScheduleIiiController {
  constructor(private readonly scheduleIiiService: ScheduleIiiService) {}

  @Get('profile')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Get entity Schedule III & CARO compliance profile' })
  getProfile(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<EntityComplianceProfileSummary | null> {
    return this.scheduleIiiService.getProfile(organisationId, entityId);
  }

  @Put('profile')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Update entity Schedule III & CARO compliance profile' })
  upsertProfile(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertComplianceProfileSchema))
    body: UpsertComplianceProfileInput,
  ): Promise<EntityComplianceProfileSummary> {
    return this.scheduleIiiService.upsertProfile(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('statements')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Generate Schedule III Division I/II/III statements with comparatives' })
  @ApiQuery({ name: 'division', required: false })
  @ApiQuery({ name: 'asOfDate', required: false })
  @ApiQuery({ name: 'comparativeAsOfDate', required: false })
  generateStatements(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('division') division?: ScheduleIIIDivision,
    @Query('asOfDate') asOfDate?: string,
    @Query('comparativeAsOfDate') comparativeAsOfDate?: string,
  ): Promise<ScheduleIIIStatementPackage> {
    return this.scheduleIiiService.generateStatements(
      organisationId,
      entityId,
      division,
      asOfDate,
      comparativeAsOfDate,
    );
  }

  @Get('caro')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'List CARO 2020 clause assessments for entity' })
  listCaro(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<CaroClauseAssessmentSummary[]> {
    return this.scheduleIiiService.listCaroAssessments(organisationId, entityId);
  }

  @Put('caro')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Record or update a CARO 2020 clause assessment' })
  upsertCaro(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertCaroClauseSchema))
    body: UpsertCaroClauseInput,
  ): Promise<CaroClauseAssessmentSummary> {
    return this.scheduleIiiService.upsertCaroAssessment(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }
}
