import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AccountingPolicySummary } from '@ledgerx/shared';
import {
  createAccountingPolicySchema,
  type CreateAccountingPolicyInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { StandardsService } from './standards.service';

@ApiTags('policies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/policies')
export class PoliciesController {
  constructor(private readonly standardsService: StandardsService) {}

  @Get()
  @RequirePermissions('standards:read')
  @ApiOperation({ summary: 'List entity accounting policies' })
  list(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<AccountingPolicySummary[]> {
    return this.standardsService.listPolicies(organisationId, entityId);
  }

  @Post()
  @RequirePermissions('standards:manage')
  @ApiOperation({ summary: 'Create or update an entity accounting policy linked to a standard' })
  upsert(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAccountingPolicySchema))
    body: CreateAccountingPolicyInput,
  ): Promise<AccountingPolicySummary> {
    return this.standardsService.upsertPolicy(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }
}
