import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AccountingPeriodSummary,
  BranchSummary,
  EntitySummary,
  FinancialYearSummary,
} from '@ledgerx/shared';
import {
  createBranchSchema,
  createEntitySchema,
  createFinancialYearSchema,
  type CreateBranchInput,
  type CreateEntityInput,
  type CreateFinancialYearInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { EntitiesService } from './entities.service';

@ApiTags('entities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId')
export class EntitiesController {
  constructor(private readonly entitiesService: EntitiesService) {}

  @Get('entities')
  @RequirePermissions('entity:read')
  @ApiOperation({ summary: 'List legal entities in an organisation' })
  listEntities(
    @Param('organisationId') organisationId: string,
  ): Promise<EntitySummary[]> {
    return this.entitiesService.listEntities(organisationId);
  }

  @Post('entities')
  @RequirePermissions('entity:manage')
  @ApiOperation({ summary: 'Create a legal entity in an organisation' })
  createEntity(
    @Param('organisationId') organisationId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createEntitySchema)) body: CreateEntityInput,
  ): Promise<EntitySummary> {
    return this.entitiesService.createEntity(organisationId, user.id, body);
  }

  @Post('entities/:entityId/branches')
  @RequirePermissions('entity:manage')
  @ApiOperation({ summary: 'Create a branch under an entity' })
  createBranch(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createBranchSchema)) body: CreateBranchInput,
  ): Promise<BranchSummary> {
    return this.entitiesService.createBranch(organisationId, entityId, user.id, body);
  }

  @Get('entities/:entityId/financial-years')
  @RequirePermissions('entity:read')
  @ApiOperation({ summary: 'List financial years and accounting periods for an entity' })
  listFinancialYears(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<FinancialYearSummary[]> {
    return this.entitiesService.listFinancialYears(organisationId, entityId);
  }

  @Post('entities/:entityId/financial-years')
  @RequirePermissions('entity:manage')
  @ApiOperation({ summary: 'Create a financial year with monthly accounting periods' })
  createFinancialYear(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createFinancialYearSchema))
    body: CreateFinancialYearInput,
  ): Promise<FinancialYearSummary> {
    return this.entitiesService.createFinancialYear(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Patch('periods/:periodId/lock')
  @RequirePermissions('period:lock')
  @ApiOperation({ summary: 'Lock an accounting period' })
  lockPeriod(
    @Param('organisationId') organisationId: string,
    @Param('periodId') periodId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ): Promise<AccountingPeriodSummary> {
    return this.entitiesService.togglePeriodLock(
      organisationId,
      periodId,
      user.id,
      true,
    );
  }

  @Patch('periods/:periodId/unlock')
  @RequirePermissions('period:lock')
  @ApiOperation({ summary: 'Unlock an accounting period' })
  unlockPeriod(
    @Param('organisationId') organisationId: string,
    @Param('periodId') periodId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ): Promise<AccountingPeriodSummary> {
    return this.entitiesService.togglePeriodLock(
      organisationId,
      periodId,
      user.id,
      false,
    );
  }
}
