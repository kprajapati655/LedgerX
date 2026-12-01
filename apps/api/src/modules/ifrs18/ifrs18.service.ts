import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  buildIfrs18Statement,
  type Ifrs18Category,
  type Ifrs18ComparableSubtotal,
  type Ifrs18MpmAdjustment,
  type Ifrs18StatementPackage,
} from '@ledgerx/reporting-core';
import type { Ifrs18ConfigSummary } from '@ledgerx/shared';
import type {
  CreateIfrs18MpmInput,
  UpsertIfrs18ClassificationInput,
  UpsertIfrs18ConfigInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';
import { TrialBalanceService } from '../trial-balance/trial-balance.service';

@Injectable()
export class Ifrs18Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trialBalanceService: TrialBalanceService,
  ) {}

  async getConfig(
    organisationId: string,
    entityId: string,
  ): Promise<Ifrs18ConfigSummary | null> {
    await this.assertEntityInOrg(organisationId, entityId);
    const row = await this.prisma.ifrs18EntityConfig.findUnique({
      where: { entityId },
    });
    if (!row) return null;

    return {
      id: row.id,
      entityId: row.entityId,
      earlyApplication: row.earlyApplication,
      transitionNotes: row.transitionNotes,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async upsertConfig(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertIfrs18ConfigInput,
  ): Promise<Ifrs18ConfigSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const saved = await this.prisma.$transaction(async (tx) => {
      const cfg = await tx.ifrs18EntityConfig.upsert({
        where: { entityId },
        update: {
          earlyApplication: input.earlyApplication,
          transitionNotes: input.transitionNotes,
          updatedBy: userId,
        },
        create: {
          entityId,
          earlyApplication: input.earlyApplication,
          transitionNotes: input.transitionNotes,
          updatedBy: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'IFRS18_CONFIG_UPDATED',
          resourceType: 'Ifrs18EntityConfig',
          resourceId: cfg.id,
          metadata: {
            entityId,
            earlyApplication: cfg.earlyApplication,
          },
        },
      });

      return cfg;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      earlyApplication: saved.earlyApplication,
      transitionNotes: saved.transitionNotes,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async upsertClassification(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertIfrs18ClassificationInput,
  ) {
    await this.assertEntityInOrg(organisationId, entityId);

    const account = await this.prisma.account.findFirst({
      where: { id: input.accountId, entityId },
    });
    if (!account) {
      throw new NotFoundException('Account not found in entity');
    }

    return this.prisma.$transaction(async (tx) => {
      const row = await tx.ifrs18AccountClassification.upsert({
        where: { accountId: input.accountId },
        update: {
          category: input.category,
          disaggregationGroup: input.disaggregationGroup ?? null,
        },
        create: {
          entityId,
          accountId: input.accountId,
          category: input.category,
          disaggregationGroup: input.disaggregationGroup ?? null,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'IFRS18_CLASSIFICATION_UPDATED',
          resourceType: 'Ifrs18AccountClassification',
          resourceId: row.id,
          metadata: {
            entityId,
            accountId: input.accountId,
            category: input.category,
          },
        },
      });

      return row;
    });
  }

  async createMpm(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateIfrs18MpmInput,
  ) {
    await this.assertEntityInOrg(organisationId, entityId);

    const existing = await this.prisma.ifrs18Mpm.findUnique({
      where: { entityId_name: { entityId, name: input.name } },
    });
    if (existing) {
      throw new ConflictException(`MPM "${input.name}" already exists`);
    }

    return this.prisma.$transaction(async (tx) => {
      const mpm = await tx.ifrs18Mpm.create({
        data: {
          entityId,
          name: input.name,
          comparableSubtotal: input.comparableSubtotal,
          adjustmentsJson: input.adjustments as never,
          createdById: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'IFRS18_MPM_CREATED',
          resourceType: 'Ifrs18Mpm',
          resourceId: mpm.id,
          metadata: {
            entityId,
            name: mpm.name,
            comparableSubtotal: mpm.comparableSubtotal,
          },
        },
      });

      return mpm;
    });
  }

  async generateStatement(
    organisationId: string,
    entityId: string,
    periodStartDate?: string,
    asOfDate?: string,
  ): Promise<Ifrs18StatementPackage> {
    await this.assertEntityInOrg(organisationId, entityId);

    const [config, classes, mpms, trialBalance] = await Promise.all([
      this.prisma.ifrs18EntityConfig.findUnique({ where: { entityId } }),
      this.prisma.ifrs18AccountClassification.findMany({ where: { entityId } }),
      this.prisma.ifrs18Mpm.findMany({
        where: { entityId },
        orderBy: { createdAt: 'asc' },
      }),
      this.trialBalanceService.getTrialBalance(organisationId, entityId, asOfDate),
    ]);

    return buildIfrs18Statement({
      trialBalance,
      periodStartDate: periodStartDate ?? '2026-04-01',
      earlyApplication: config?.earlyApplication ?? false,
      classifications: classes.map((c) => ({
        accountId: c.accountId,
        category: c.category as Ifrs18Category,
        disaggregationGroup: c.disaggregationGroup,
      })),
      mpms: mpms.map((m) => ({
        id: m.id,
        name: m.name,
        comparableSubtotal: m.comparableSubtotal as Ifrs18ComparableSubtotal,
        adjustments: m.adjustmentsJson as unknown as Ifrs18MpmAdjustment[],
      })),
    });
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
