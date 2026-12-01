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
import type {
  GstReconciliationEntrySummary,
  IncomeTaxComputationSummary,
  TaxRuleSummary,
  TaxTransactionSummary,
} from '@ledgerx/shared';
import {
  createGstReconciliationSchema,
  createIncomeTaxComputationSchema,
  createTaxRuleSchema,
  createTaxTransactionSchema,
  type CreateGstReconciliationInput,
  type CreateIncomeTaxComputationInput,
  type CreateTaxRuleInput,
  type CreateTaxTransactionInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TaxationService } from './taxation.service';

@ApiTags('taxation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/taxation')
export class TaxationController {
  constructor(private readonly taxationService: TaxationService) {}

  @Get('rules')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List version-controlled tax rules by jurisdiction' })
  listRules(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('jurisdiction') jurisdiction?: string,
  ): Promise<TaxRuleSummary[]> {
    return this.taxationService.listRules(
      organisationId,
      entityId,
      jurisdiction,
    );
  }

  @Post('rules')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create a new versioned tax rule' })
  createRule(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createTaxRuleSchema)) body: CreateTaxRuleInput,
  ): Promise<TaxRuleSummary> {
    return this.taxationService.createRuleVersion(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('transactions')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List GST, TDS, TCS, and international tax transactions' })
  listTransactions(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<TaxTransactionSummary[]> {
    return this.taxationService.listTransactions(organisationId, entityId);
  }

  @Post('transactions')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Calculate and record a tax transaction using versioned rule' })
  createTransaction(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createTaxTransactionSchema))
    body: CreateTaxTransactionInput,
  ): Promise<TaxTransactionSummary> {
    return this.taxationService.createTransaction(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('gst-reconciliation')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List Books vs GSTR-2B ITC reconciliation entries' })
  listGstReconciliation(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<GstReconciliationEntrySummary[]> {
    return this.taxationService.listGstReconciliation(organisationId, entityId);
  }

  @Post('gst-reconciliation')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Reconcile an invoice between Books ITC and GSTR-2B portal' })
  createGstReconciliation(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createGstReconciliationSchema))
    body: CreateGstReconciliationInput,
  ): Promise<GstReconciliationEntrySummary> {
    return this.taxationService.createGstReconciliation(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('income-tax')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List Current Tax & Deferred Tax computations' })
  listIncomeTax(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<IncomeTaxComputationSummary[]> {
    return this.taxationService.listIncomeTaxComputations(
      organisationId,
      entityId,
    );
  }

  @Post('income-tax')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Compute and persist Current Tax and Deferred Tax (DTA/DTL)' })
  createIncomeTax(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createIncomeTaxComputationSchema))
    body: CreateIncomeTaxComputationInput,
  ): Promise<IncomeTaxComputationSummary> {
    return this.taxationService.createIncomeTaxComputation(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }
}
