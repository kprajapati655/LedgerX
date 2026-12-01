import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuditEngagementSummary } from '@ledgerx/shared';
import {
  createAuditEngagementSchema,
  createAuditObservationSchema,
  createAuditProgrammeItemSchema,
  createAuditReportSchema,
  createAuditRiskSchema,
  createAuditWorkingPaperSchema,
  respondAuditObservationSchema,
  updateAuditProgrammeItemSchema,
  type CreateAuditEngagementInput,
  type CreateAuditObservationInput,
  type CreateAuditProgrammeItemInput,
  type CreateAuditReportInput,
  type CreateAuditRiskInput,
  type CreateAuditWorkingPaperInput,
  type RespondAuditObservationInput,
  type UpdateAuditProgrammeItemInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuditService } from './audit.service';

@ApiTags('audit')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('engagements')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List audit engagements for entity' })
  listEngagements(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<AuditEngagementSummary[]> {
    return this.auditService.listEngagements(organisationId, entityId);
  }

  @Post('engagements')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create audit engagement plan and compute materiality' })
  createEngagement(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditEngagementSchema))
    body: CreateAuditEngagementInput,
  ): Promise<AuditEngagementSummary> {
    return this.auditService.createEngagement(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('engagements/:engagementId')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'Get full audit engagement workspace' })
  getEngagementWorkspace(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('engagementId') engagementId: string,
  ) {
    return this.auditService.getEngagementWorkspace(
      organisationId,
      entityId,
      engagementId,
    );
  }

  @Post('risks')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Record risk & internal control assessment' })
  createRisk(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditRiskSchema))
    body: CreateAuditRiskInput,
  ) {
    return this.auditService.createRiskAssessment(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post('programme')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Add audit programme item with sampling calculation' })
  createProgrammeItem(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditProgrammeItemSchema))
    body: CreateAuditProgrammeItemInput,
  ) {
    return this.auditService.createProgrammeItem(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Patch('programme/:itemId')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Update audit programme item status & conclusion' })
  updateProgrammeItem(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(updateAuditProgrammeItemSchema))
    body: UpdateAuditProgrammeItemInput,
  ) {
    return this.auditService.updateProgrammeItem(
      organisationId,
      entityId,
      user.id,
      itemId,
      body,
    );
  }

  @Post('working-papers')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create audit working paper and evidence record' })
  createWorkingPaper(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditWorkingPaperSchema))
    body: CreateAuditWorkingPaperInput,
  ) {
    return this.auditService.createWorkingPaper(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post('observations')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Log audit exception / observation' })
  createObservation(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditObservationSchema))
    body: CreateAuditObservationInput,
  ) {
    return this.auditService.createObservation(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Patch('observations/:observationId/respond')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Record management response on audit observation' })
  respondObservation(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('observationId') observationId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(respondAuditObservationSchema))
    body: RespondAuditObservationInput,
  ) {
    return this.auditService.respondToObservation(
      organisationId,
      entityId,
      user.id,
      observationId,
      body,
    );
  }

  @Post('reports')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Evaluate audit conclusion and issue audit report' })
  createReport(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAuditReportSchema))
    body: CreateAuditReportInput,
  ) {
    return this.auditService.createReport(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('logs/verify')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'Verify tamper-evident audit log hash chain' })
  verifyLogs(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.auditService.verifyTamperEvidentLogs(organisationId, entityId);
  }
}
