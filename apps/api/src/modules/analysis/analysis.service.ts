import { Injectable, NotFoundException } from '@nestjs/common';
import {
  computeBudgetVariance,
  computeCapitalBudgeting,
  computeCostingAndCvpAnalysis,
  computeGrowthForecast,
  computeRatioAnalysisSuite,
  type ExplainedMetric,
} from '@ledgerx/reporting-core';
import type {
  BudgetPlanSummary,
  CapitalBudgetProjectSummary,
} from '@ledgerx/shared';
import type {
  CostingRequestInput,
  CreateBudgetPlanInput,
  CreateCapitalProjectInput,
  ForecastRequestInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AnalysisService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertEntityAccess(organisationId: string, entityId: string) {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }
    return entity;
  }

  async getLiveRatioSuite(
    organisationId: string,
    entityId: string,
    weightedAverageShares = 10000,
  ): Promise<ExplainedMetric[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const entries = await this.prisma.ledgerEntry.findMany({
      where: { entityId },
      include: { account: true },
    });

    let revenueMinor = 0;
    let cogsMinor = 0;
    let operatingExpensesMinor = 0;
    let depreciationAndAmortisationMinor = 0;
    let interestExpenseMinor = 0;
    let taxExpenseMinor = 0;
    let currentAssetsMinor = 0;
    let inventoryMinor = 0;
    let currentLiabilitiesMinor = 0;
    let totalAssetsMinor = 0;
    let totalLiabilitiesMinor = 0;
    let totalEquityMinor = 0;

    for (const entry of entries) {
      const debit = Number(entry.debitMinor);
      const credit = Number(entry.creditMinor);
      const netDebit = debit - credit;
      const netCredit = credit - debit;
      const nameUpper = entry.account.name.toUpperCase();

      switch (entry.account.type) {
        case 'INCOME':
          revenueMinor += netCredit;
          break;
        case 'EXPENSE':
          if (nameUpper.includes('COGS') || nameUpper.includes('COST OF GOODS') || nameUpper.includes('PURCHASE')) {
            cogsMinor += netDebit;
          } else if (nameUpper.includes('DEPRECIATION') || nameUpper.includes('AMORTISATION')) {
            depreciationAndAmortisationMinor += netDebit;
            operatingExpensesMinor += netDebit;
          } else if (nameUpper.includes('INTEREST') || nameUpper.includes('FINANCE')) {
            interestExpenseMinor += netDebit;
          } else if (nameUpper.includes('TAX')) {
            taxExpenseMinor += netDebit;
          } else {
            operatingExpensesMinor += netDebit;
          }
          break;
        case 'ASSET':
          totalAssetsMinor += netDebit;
          if (!nameUpper.includes('NON_CURRENT') && !nameUpper.includes('FIXED') && !nameUpper.includes('PROPERTY')) {
            currentAssetsMinor += netDebit;
          }
          if (nameUpper.includes('INVENTORY') || nameUpper.includes('STOCK')) {
            inventoryMinor += netDebit;
          }
          break;
        case 'LIABILITY':
          totalLiabilitiesMinor += netCredit;
          if (!nameUpper.includes('NON_CURRENT') && !nameUpper.includes('TERM LOAN')) {
            currentLiabilitiesMinor += netCredit;
          }
          break;
        case 'EQUITY':
          totalEquityMinor += netCredit;
          break;
      }
    }

    return computeRatioAnalysisSuite({
      revenueMinor,
      cogsMinor,
      operatingExpensesMinor,
      depreciationAndAmortisationMinor,
      interestExpenseMinor,
      taxExpenseMinor,
      currentAssetsMinor,
      inventoryMinor,
      currentLiabilitiesMinor,
      totalAssetsMinor,
      totalLiabilitiesMinor,
      totalEquityMinor,
      weightedAverageShares,
    });
  }

  async listBudgets(
    organisationId: string,
    entityId: string,
  ): Promise<BudgetPlanSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.budgetPlan.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => {
      const variance = computeBudgetVariance({
        budgetAmountMinor: Number(row.budgetAmountMinor),
        actualAmountMinor: Number(row.actualAmountMinor),
        isRevenueLine: row.isRevenueLine,
      });
      return {
        id: row.id,
        entityId: row.entityId,
        title: row.title,
        financialYearLabel: row.financialYearLabel,
        accountCode: row.accountCode,
        accountName: row.accountName,
        isRevenueLine: row.isRevenueLine,
        budgetAmountMinor: Number(row.budgetAmountMinor),
        actualAmountMinor: Number(row.actualAmountMinor),
        varianceMinor: variance.varianceMinor,
        variancePct: variance.variancePct,
        status: variance.status,
        formula: variance.formula,
      };
    });
  }

  async createBudget(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateBudgetPlanInput,
  ): Promise<BudgetPlanSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const created = await this.prisma.budgetPlan.create({
      data: {
        entityId,
        title: input.title,
        financialYearLabel: input.financialYearLabel,
        accountCode: input.accountCode,
        accountName: input.accountName,
        isRevenueLine: input.isRevenueLine,
        budgetAmountMinor: BigInt(input.budgetAmountMinor),
        actualAmountMinor: BigInt(input.actualAmountMinor),
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'BUDGET_PLAN_CREATED',
        resourceType: 'BudgetPlan',
        resourceId: created.id,
        metadata: {
          title: created.title,
          budgetAmountMinor: Number(created.budgetAmountMinor),
        },
      },
    });

    const variance = computeBudgetVariance({
      budgetAmountMinor: Number(created.budgetAmountMinor),
      actualAmountMinor: Number(created.actualAmountMinor),
      isRevenueLine: created.isRevenueLine,
    });

    return {
      id: created.id,
      entityId: created.entityId,
      title: created.title,
      financialYearLabel: created.financialYearLabel,
      accountCode: created.accountCode,
      accountName: created.accountName,
      isRevenueLine: created.isRevenueLine,
      budgetAmountMinor: Number(created.budgetAmountMinor),
      actualAmountMinor: Number(created.actualAmountMinor),
      varianceMinor: variance.varianceMinor,
      variancePct: variance.variancePct,
      status: variance.status,
      formula: variance.formula,
    };
  }

  async runForecast(
    organisationId: string,
    entityId: string,
    input: ForecastRequestInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    return computeGrowthForecast(input);
  }

  async runCosting(
    organisationId: string,
    entityId: string,
    input: CostingRequestInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    return computeCostingAndCvpAnalysis(input);
  }

  async listCapitalProjects(
    organisationId: string,
    entityId: string,
  ): Promise<CapitalBudgetProjectSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.capitalBudgetProject.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      projectName: r.projectName,
      discountRateBps: r.discountRateBps,
      initialOutlayMinor: Number(r.initialOutlayMinor),
      cashFlowsMinor: Array.isArray(r.cashFlowsJson)
        ? (r.cashFlowsJson as number[])
        : [],
      npvMinor: Number(r.npvMinor),
      irrBps: r.irrBps,
      paybackPeriods: r.paybackPeriods,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createCapitalProject(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateCapitalProjectInput,
  ): Promise<CapitalBudgetProjectSummary & { metrics: ExplainedMetric[] }> {
    await this.assertEntityAccess(organisationId, entityId);
    const evaluated = computeCapitalBudgeting({
      initialOutlayMinor: input.initialOutlayMinor,
      discountRateBps: input.discountRateBps,
      cashFlowsMinor: input.cashFlowsMinor,
    });

    const created = await this.prisma.capitalBudgetProject.create({
      data: {
        entityId,
        projectName: input.projectName,
        discountRateBps: input.discountRateBps,
        initialOutlayMinor: BigInt(input.initialOutlayMinor),
        cashFlowsJson: input.cashFlowsMinor,
        npvMinor: BigInt(evaluated.npvMinor),
        irrBps: evaluated.irrBps,
        paybackPeriods: evaluated.paybackPeriods,
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'CAPITAL_PROJECT_EVALUATED',
        resourceType: 'CapitalBudgetProject',
        resourceId: created.id,
        metadata: {
          projectName: created.projectName,
          npvMinor: evaluated.npvMinor,
          irrBps: evaluated.irrBps,
        },
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      projectName: created.projectName,
      discountRateBps: created.discountRateBps,
      initialOutlayMinor: Number(created.initialOutlayMinor),
      cashFlowsMinor: input.cashFlowsMinor,
      npvMinor: Number(created.npvMinor),
      irrBps: created.irrBps,
      paybackPeriods: created.paybackPeriods,
      createdAt: created.createdAt.toISOString(),
      metrics: evaluated.metrics,
    };
  }
}
