import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildFinancialStatementPackage,
  runCrossStatementReconciliation,
  type CrossStatementReconciliationReport,
  type StatementLineCategory,
} from '@ledgerx/reporting-core';
import type { ReconciliationRunSummary } from '@ledgerx/shared';
import { PrismaService } from '../database/prisma.service';
import { TrialBalanceService } from '../trial-balance/trial-balance.service';

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trialBalanceService: TrialBalanceService,
  ) {}

  async runLive(
    organisationId: string,
    entityId: string,
    asOfDate?: string,
  ): Promise<CrossStatementReconciliationReport> {
    await this.assertEntityInOrg(organisationId, entityId);

    const [trialBalance, mappings, notes] = await Promise.all([
      this.trialBalanceService.getTrialBalance(organisationId, entityId, asOfDate),
      this.prisma.accountMapping.findMany({ where: { entityId } }),
      this.prisma.disclosureNote.findMany({ where: { entityId } }),
    ]);

    const mappedRules = mappings.map((m) => ({
      accountId: m.accountId,
      lineCategory: m.lineCategory as StatementLineCategory,
      noteNumber: m.noteNumber,
    }));

    const noteInputs = notes.map((n) => ({
      noteKey: n.noteKey,
      title: n.title,
      content: n.content,
    }));

    const statementPackage = buildFinancialStatementPackage(
      trialBalance,
      mappedRules,
      noteInputs,
    );

    return runCrossStatementReconciliation({
      trialBalance,
      statementPackage,
      explicitMappings: mappedRules,
      disclosureNotes: noteInputs,
    });
  }

  async recordRun(
    organisationId: string,
    entityId: string,
    userId: string,
    asOfDate?: string,
  ): Promise<{ run: ReconciliationRunSummary; report: CrossStatementReconciliationReport }> {
    const report = await this.runLive(organisationId, entityId, asOfDate);

    const created = await this.prisma.$transaction(async (tx) => {
      const run = await tx.reconciliationRun.create({
        data: {
          entityId,
          asOfDate: asOfDate ?? null,
          isReadyForRelease: report.isReadyForRelease,
          passedCount: report.passedCount,
          failedCount: report.failedCount,
          warningCount: report.warningCount,
          reportJson: report as never,
          runById: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'RECONCILIATION_RUN_RECORDED',
          resourceType: 'ReconciliationRun',
          resourceId: run.id,
          metadata: {
            entityId,
            isReadyForRelease: run.isReadyForRelease,
            passedCount: run.passedCount,
            failedCount: run.failedCount,
          },
        },
      });

      return run;
    });

    return {
      run: {
        id: created.id,
        entityId: created.entityId,
        asOfDate: created.asOfDate,
        isReadyForRelease: created.isReadyForRelease,
        passedCount: created.passedCount,
        failedCount: created.failedCount,
        warningCount: created.warningCount,
        createdAt: created.createdAt.toISOString(),
      },
      report,
    };
  }

  async listHistory(
    organisationId: string,
    entityId: string,
  ): Promise<ReconciliationRunSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.reconciliationRun.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    return rows.map((row) => ({
      id: row.id,
      entityId: row.entityId,
      asOfDate: row.asOfDate,
      isReadyForRelease: row.isReadyForRelease,
      passedCount: row.passedCount,
      failedCount: row.failedCount,
      warningCount: row.warningCount,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private async assertEntityInOrg(
    organisationId: string,
    entityId: string,
  ): Promise<void> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }
  }
}
