import { Injectable, NotFoundException } from '@nestjs/common';
import {
  STARTER_TAX_RULES,
  computeCurrentAndDeferredTax,
  computeGstBreakdown,
  computeWithholdingTax,
  evaluateGstReconciliationLine,
  resolveTaxRuleVersion,
} from '@ledgerx/accounting-core';
import type {
  GstReconciliationEntrySummary,
  IncomeTaxComputationSummary,
  TaxRuleSummary,
  TaxTransactionSummary,
} from '@ledgerx/shared';
import type {
  CreateGstReconciliationInput,
  CreateIncomeTaxComputationInput,
  CreateTaxRuleInput,
  CreateTaxTransactionInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class TaxationService {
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

  private async ensureStarterRules() {
    const count = await this.prisma.taxRule.count();
    if (count > 0) return;

    await this.prisma.taxRule.createMany({
      data: STARTER_TAX_RULES.map((r) => ({
        jurisdiction: r.jurisdiction,
        taxCategory: r.taxCategory,
        ruleCode: r.ruleCode,
        title: r.title,
        versionNumber: r.versionNumber,
        rateBps: r.rateBps,
        thresholdMinor: BigInt(r.thresholdMinor),
        effectiveFrom: new Date(`${r.effectiveFrom}T00:00:00.000Z`),
        effectiveTo: r.effectiveTo
          ? new Date(`${r.effectiveTo}T23:59:59.999Z`)
          : null,
        isActive: r.isActive,
      })),
      skipDuplicates: true,
    });
  }

  async listRules(
    organisationId: string,
    entityId: string,
    jurisdiction?: string,
  ): Promise<TaxRuleSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    await this.ensureStarterRules();

    const rows = await this.prisma.taxRule.findMany({
      where: jurisdiction ? { jurisdiction: jurisdiction.toUpperCase() } : {},
      orderBy: [
        { jurisdiction: 'asc' },
        { ruleCode: 'asc' },
        { versionNumber: 'desc' },
      ],
    });

    return rows.map((r) => ({
      id: r.id,
      jurisdiction: r.jurisdiction,
      taxCategory: r.taxCategory,
      ruleCode: r.ruleCode,
      title: r.title,
      versionNumber: r.versionNumber,
      rateBps: r.rateBps,
      thresholdMinor: Number(r.thresholdMinor),
      effectiveFrom: r.effectiveFrom.toISOString().slice(0, 10),
      effectiveTo: r.effectiveTo
        ? r.effectiveTo.toISOString().slice(0, 10)
        : null,
      isActive: r.isActive,
    }));
  }

  async createRuleVersion(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateTaxRuleInput,
  ): Promise<TaxRuleSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    await this.ensureStarterRules();

    const latest = await this.prisma.taxRule.findFirst({
      where: { jurisdiction: input.jurisdiction, ruleCode: input.ruleCode },
      orderBy: { versionNumber: 'desc' },
    });

    const versionNumber = (latest?.versionNumber ?? 0) + 1;
    const created = await this.prisma.taxRule.create({
      data: {
        jurisdiction: input.jurisdiction,
        taxCategory: input.taxCategory,
        ruleCode: input.ruleCode,
        title: input.title,
        versionNumber,
        rateBps: input.rateBps,
        thresholdMinor: BigInt(input.thresholdMinor),
        effectiveFrom: new Date(`${input.effectiveFrom}T00:00:00.000Z`),
        effectiveTo: input.effectiveTo
          ? new Date(`${input.effectiveTo}T23:59:59.999Z`)
          : null,
        isActive: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'TAX_RULE_VERSION_CREATED',
        resourceType: 'TaxRule',
        resourceId: created.id,
        metadata: {
          jurisdiction: created.jurisdiction,
          ruleCode: created.ruleCode,
          versionNumber: created.versionNumber,
        },
      },
    });

    return {
      id: created.id,
      jurisdiction: created.jurisdiction,
      taxCategory: created.taxCategory,
      ruleCode: created.ruleCode,
      title: created.title,
      versionNumber: created.versionNumber,
      rateBps: created.rateBps,
      thresholdMinor: Number(created.thresholdMinor),
      effectiveFrom: created.effectiveFrom.toISOString().slice(0, 10),
      effectiveTo: created.effectiveTo
        ? created.effectiveTo.toISOString().slice(0, 10)
        : null,
      isActive: created.isActive,
    };
  }

  async listTransactions(
    organisationId: string,
    entityId: string,
  ): Promise<TaxTransactionSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.taxTransaction.findMany({
      where: { entityId },
      orderBy: { transactionDate: 'desc' },
    });

    return rows.map((t) => ({
      id: t.id,
      entityId: t.entityId,
      taxCategory: t.taxCategory,
      ruleCode: t.ruleCode,
      counterpartyName: t.counterpartyName,
      counterpartyTaxId: t.counterpartyTaxId,
      transactionDate: t.transactionDate.toISOString().slice(0, 10),
      taxableAmountMinor: Number(t.taxableAmountMinor),
      cgstMinor: Number(t.cgstMinor),
      sgstMinor: Number(t.sgstMinor),
      igstMinor: Number(t.igstMinor),
      itcEligible: t.itcEligible,
      withholdingMinor: Number(t.withholdingMinor),
      totalTaxMinor: Number(t.totalTaxMinor),
    }));
  }

  async createTransaction(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateTaxTransactionInput,
  ): Promise<TaxTransactionSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    await this.ensureStarterRules();

    const dbRules = await this.prisma.taxRule.findMany({
      where: {
        jurisdiction: input.jurisdiction.toUpperCase(),
        ruleCode: input.ruleCode.toUpperCase(),
      },
    });

    const activeRule = resolveTaxRuleVersion(
      dbRules.map((r) => ({
        ruleCode: r.ruleCode,
        jurisdiction: r.jurisdiction,
        taxCategory: r.taxCategory,
        title: r.title,
        versionNumber: r.versionNumber,
        rateBps: r.rateBps,
        thresholdMinor: Number(r.thresholdMinor),
        effectiveFrom: r.effectiveFrom.toISOString().slice(0, 10),
        effectiveTo: r.effectiveTo
          ? r.effectiveTo.toISOString().slice(0, 10)
          : null,
        isActive: r.isActive,
      })),
      {
        jurisdiction: input.jurisdiction.toUpperCase(),
        ruleCode: input.ruleCode.toUpperCase(),
        applicableDate: input.transactionDate,
      },
    );

    if (!activeRule) {
      throw new NotFoundException(
        `No active tax rule version found for ${input.jurisdiction}:${input.ruleCode} on ${input.transactionDate}`,
      );
    }

    let cgstMinor = 0;
    let sgstMinor = 0;
    let igstMinor = 0;
    let withholdingMinor = 0;
    let totalTaxMinor = 0;

    if (activeRule.taxCategory === 'GST') {
      const gst = computeGstBreakdown({
        taxableAmountMinor: input.taxableAmountMinor,
        rateBps: activeRule.rateBps,
        supplierStateCode: input.supplierStateCode,
        recipientStateCode: input.recipientStateCode,
        itcEligible: input.itcEligible,
      });
      cgstMinor = gst.cgstMinor;
      sgstMinor = gst.sgstMinor;
      igstMinor = gst.igstMinor;
      totalTaxMinor = gst.totalTaxMinor;
    } else if (
      activeRule.taxCategory === 'TDS' ||
      activeRule.taxCategory === 'TCS' ||
      activeRule.taxCategory === 'WITHHOLDING_TAX'
    ) {
      const wht = computeWithholdingTax({
        grossAmountMinor: input.taxableAmountMinor,
        rateBps: activeRule.rateBps,
        thresholdMinor: activeRule.thresholdMinor,
      });
      withholdingMinor = wht.taxMinor;
      totalTaxMinor = wht.taxMinor;
    } else {
      totalTaxMinor = Math.round(
        (input.taxableAmountMinor * activeRule.rateBps) / 10000,
      );
    }

    const created = await this.prisma.taxTransaction.create({
      data: {
        entityId,
        taxCategory: activeRule.taxCategory,
        ruleCode: activeRule.ruleCode,
        counterpartyName: input.counterpartyName,
        counterpartyTaxId: input.counterpartyTaxId,
        transactionDate: new Date(`${input.transactionDate}T00:00:00.000Z`),
        taxableAmountMinor: BigInt(input.taxableAmountMinor),
        cgstMinor: BigInt(cgstMinor),
        sgstMinor: BigInt(sgstMinor),
        igstMinor: BigInt(igstMinor),
        itcEligible: input.itcEligible,
        withholdingMinor: BigInt(withholdingMinor),
        totalTaxMinor: BigInt(totalTaxMinor),
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'TAX_TRANSACTION_RECORDED',
        resourceType: 'TaxTransaction',
        resourceId: created.id,
        metadata: {
          ruleCode: created.ruleCode,
          taxCategory: created.taxCategory,
          totalTaxMinor,
        },
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      taxCategory: created.taxCategory,
      ruleCode: created.ruleCode,
      counterpartyName: created.counterpartyName,
      counterpartyTaxId: created.counterpartyTaxId,
      transactionDate: created.transactionDate.toISOString().slice(0, 10),
      taxableAmountMinor: Number(created.taxableAmountMinor),
      cgstMinor: Number(created.cgstMinor),
      sgstMinor: Number(created.sgstMinor),
      igstMinor: Number(created.igstMinor),
      itcEligible: created.itcEligible,
      withholdingMinor: Number(created.withholdingMinor),
      totalTaxMinor: Number(created.totalTaxMinor),
    };
  }

  async listGstReconciliation(
    organisationId: string,
    entityId: string,
  ): Promise<GstReconciliationEntrySummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.gstReconciliationEntry.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      invoiceNumber: r.invoiceNumber,
      supplierGstin: r.supplierGstin,
      booksTaxMinor: Number(r.booksTaxMinor),
      portalTaxMinor: Number(r.portalTaxMinor),
      varianceMinor: Number(r.varianceMinor),
      matchStatus: r.matchStatus,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createGstReconciliation(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateGstReconciliationInput,
  ): Promise<GstReconciliationEntrySummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const evaluated = evaluateGstReconciliationLine(input);

    const created = await this.prisma.gstReconciliationEntry.create({
      data: {
        entityId,
        invoiceNumber: evaluated.invoiceNumber,
        supplierGstin: evaluated.supplierGstin,
        booksTaxMinor: BigInt(evaluated.booksTaxMinor),
        portalTaxMinor: BigInt(evaluated.portalTaxMinor),
        varianceMinor: BigInt(evaluated.varianceMinor),
        matchStatus: evaluated.matchStatus,
        createdById: userId,
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      invoiceNumber: created.invoiceNumber,
      supplierGstin: created.supplierGstin,
      booksTaxMinor: Number(created.booksTaxMinor),
      portalTaxMinor: Number(created.portalTaxMinor),
      varianceMinor: Number(created.varianceMinor),
      matchStatus: created.matchStatus,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listIncomeTaxComputations(
    organisationId: string,
    entityId: string,
  ): Promise<IncomeTaxComputationSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.incomeTaxComputation.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      financialYearLabel: r.financialYearLabel,
      accountingProfitMinor: Number(r.accountingProfitMinor),
      taxableIncomeMinor: Number(r.taxableIncomeMinor),
      currentTaxMinor: Number(r.currentTaxMinor),
      deferredTaxAssetMinor: Number(r.deferredTaxAssetMinor),
      deferredTaxLiabilityMinor: Number(r.deferredTaxLiabilityMinor),
      effectiveTaxRateBps: r.effectiveTaxRateBps,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createIncomeTaxComputation(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateIncomeTaxComputationInput,
  ): Promise<IncomeTaxComputationSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const computed = computeCurrentAndDeferredTax({
      accountingProfitMinor: input.accountingProfitMinor,
      permanentDiffMinor: input.permanentDiffMinor,
      temporaryDiffMinor: input.temporaryDiffMinor,
      taxRateBps: input.taxRateBps,
    });

    const created = await this.prisma.incomeTaxComputation.create({
      data: {
        entityId,
        financialYearLabel: input.financialYearLabel,
        accountingProfitMinor: BigInt(computed.accountingProfitMinor),
        permanentDiffMinor: BigInt(input.permanentDiffMinor),
        temporaryDiffMinor: BigInt(input.temporaryDiffMinor),
        taxableIncomeMinor: BigInt(computed.taxableIncomeMinor),
        currentTaxMinor: BigInt(computed.currentTaxMinor),
        deferredTaxAssetMinor: BigInt(computed.deferredTaxAssetMinor),
        deferredTaxLiabilityMinor: BigInt(computed.deferredTaxLiabilityMinor),
        effectiveTaxRateBps: computed.effectiveTaxRateBps,
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'INCOME_TAX_COMPUTED',
        resourceType: 'IncomeTaxComputation',
        resourceId: created.id,
        metadata: {
          financialYearLabel: created.financialYearLabel,
          currentTaxMinor: computed.currentTaxMinor,
        },
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      financialYearLabel: created.financialYearLabel,
      accountingProfitMinor: Number(created.accountingProfitMinor),
      taxableIncomeMinor: Number(created.taxableIncomeMinor),
      currentTaxMinor: Number(created.currentTaxMinor),
      deferredTaxAssetMinor: Number(created.deferredTaxAssetMinor),
      deferredTaxLiabilityMinor: Number(created.deferredTaxLiabilityMinor),
      effectiveTaxRateBps: created.effectiveTaxRateBps,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
