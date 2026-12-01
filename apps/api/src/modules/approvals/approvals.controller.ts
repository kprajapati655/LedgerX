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
import type { ApprovalRequestSummary } from '@ledgerx/shared';
import {
  createApprovalSchema,
  decideApprovalSchema,
  type CreateApprovalInput,
  type DecideApprovalInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ApprovalsService } from './approvals.service';

@ApiTags('approvals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/approvals')
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Get()
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List governance approval requests for entity' })
  listApprovals(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<ApprovalRequestSummary[]> {
    return this.approvalsService.listApprovals(organisationId, entityId);
  }

  @Post()
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create a governance approval request' })
  createApproval(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createApprovalSchema))
    body: CreateApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    return this.approvalsService.createApproval(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Patch(':approvalId/decide')
  @RequirePermissions('voucher:post')
  @ApiOperation({ summary: 'Approve or reject a governance approval request' })
  decideApproval(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('approvalId') approvalId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(decideApprovalSchema))
    body: DecideApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    return this.approvalsService.decideApproval(
      organisationId,
      entityId,
      approvalId,
      user.id,
      body,
    );
  }
}
