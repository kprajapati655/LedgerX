import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ExplainedMetric } from '@ledgerx/reporting-core';
import type {
  BudgetPlanSummary,
  CapitalBudgetProjectSummary,
} from '@ledgerx/shared';
import {
  costingRequestSchema,
  createBudgetPlanSchema,
  createCapitalProjectSchema,
  forecastRequestSchema,
  type CostingRequestInput,
  type CreateBudgetPlanInput,
  type CreateCapitalProjectInput,
  type ForecastRequestInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AnalysisService } from './analysis.service';

@ApiTags('analysis')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/analysis')
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Get('ratios')
  @RequirePermissions('audit:read')
  @ApiOperation({
    summary:
      'Compute live Ratio, Profitability, Liquidity, Solvency, Working Capital, EBITDA, EPS, ROE, ROA, and ROCE with formulas and source figures',
  })
  getRatios(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('shares') shares?: string,
  ): Promise<ExplainedMetric[]> {
    const parsedShares = shares ? Math.max(1, Number(shares) || 10000) : 10000;
    return this.analysisService.getLiveRatioSuite(
      organisationId,
      entityId,
      parsedShares,
    );
  }

  @Get('budgets')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List budget vs actual variance plans' })
  listBudgets(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<BudgetPlanSummary[]> {
    return this.analysisService.listBudgets(organisationId, entityId);
  }

  @Post('budgets')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create budget plan and compute variance' })
  createBudget(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createBudgetPlanSchema))
    body: CreateBudgetPlanInput,
  ): Promise<BudgetPlanSummary> {
    return this.analysisService.createBudget(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post('forecast')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'Run multi-period growth forecast with formula' })
  runForecast(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(forecastRequestSchema))
    body: ForecastRequestInput,
  ) {
    return this.analysisService.runForecast(organisationId, entityId, body);
  }

  @Post('costing')
  @RequirePermissions('audit:read')
  @ApiOperation({
    summary:
      'Run Marginal vs Absorption Costing, Standard Costing Variances, and Break-even/CVP analysis',
  })
  runCosting(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(costingRequestSchema))
    body: CostingRequestInput,
  ) {
    return this.analysisService.runCosting(organisationId, entityId, body);
  }

  @Get('capital-budgeting')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List Capital Budgeting (NPV & IRR) projects' })
  listCapitalProjects(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<CapitalBudgetProjectSummary[]> {
    return this.analysisService.listCapitalProjects(organisationId, entityId);
  }

  @Post('capital-budgeting')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Evaluate and save Capital Budgeting (NPV, IRR, Payback)' })
  createCapitalProject(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createCapitalProjectSchema))
    body: CreateCapitalProjectInput,
  ) {
    return this.analysisService.createCapitalProject(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }
}
