import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildConsolidatedGroupReport,
  formatLocalizedDate,
  translateAmountMinor,
  type ConsolidationMethod,
  type EliminationType,
} from '@ledgerx/reporting-core';
import type {
  ConsolidationGroupSummary,
  FxRateSummary,
  IntercompanyTxSummary,
} from '@ledgerx/shared';
import type {
  AddConsolidationMemberInput,
  CreateConsolidationGroupInput,
  CreateFxRateInput,
  CreateIntercompanyInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ConsolidationService {
  constructor(private readonly prisma: PrismaService) {}

  async listFxRates(organisationId: string): Promise<FxRateSummary[]> {
    const rows = await this.prisma.fxRate.findMany({
      where: { organisationId },
      orderBy: { effectiveDate: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      organisationId: r.organisationId,
      fromCurrency: r.fromCurrency,
      toCurrency: r.toCurrency,
      effectiveDate: r.effectiveDate.toISOString().slice(0, 10),
      closingRate: r.closingRate,
      averageRate: r.averageRate,
    }));
  }

  async createFxRate(
    organisationId: string,
    input: CreateFxRateInput,
  ): Promise<FxRateSummary> {
    const effectiveDate = new Date(`${input.effectiveDate}T00:00:00.000Z`);
    const saved = await this.prisma.fxRate.upsert({
      where: {
        organisationId_fromCurrency_toCurrency_effectiveDate: {
          organisationId,
          fromCurrency: input.fromCurrency,
          toCurrency: input.toCurrency,
          effectiveDate,
        },
      },
      create: {
        organisationId,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        effectiveDate,
        closingRate: input.closingRate,
        averageRate: input.averageRate,
      },
      update: {
        closingRate: input.closingRate,
        averageRate: input.averageRate,
      },
    });
    return {
      id: saved.id,
      organisationId: saved.organisationId,
      fromCurrency: saved.fromCurrency,
      toCurrency: saved.toCurrency,
      effectiveDate: saved.effectiveDate.toISOString().slice(0, 10),
      closingRate: saved.closingRate,
      averageRate: saved.averageRate,
    };
  }

  async listGroups(
    organisationId: string,
  ): Promise<ConsolidationGroupSummary[]> {
    const rows = await this.prisma.consolidationGroup.findMany({
      where: { organisationId },
      include: { _count: { select: { members: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((g) => ({
      id: g.id,
      organisationId: g.organisationId,
      name: g.name,
      reportingCurrency: g.reportingCurrency,
      reportingFramework: g.reportingFramework,
      locale: g.locale,
      memberCount: g._count.members,
    }));
  }

  async createGroup(
    organisationId: string,
    userId: string,
    input: CreateConsolidationGroupInput,
  ): Promise<ConsolidationGroupSummary> {
    const created = await this.prisma.consolidationGroup.create({
      data: {
        organisationId,
        name: input.name,
        reportingCurrency: input.reportingCurrency,
        reportingFramework: input.reportingFramework,
        locale: input.locale,
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'CONSOLIDATION_GROUP_CREATED',
        resourceType: 'ConsolidationGroup',
        resourceId: created.id,
        metadata: {
          name: created.name,
          reportingCurrency: created.reportingCurrency,
        },
      },
    });

    return {
      id: created.id,
      organisationId: created.organisationId,
      name: created.name,
      reportingCurrency: created.reportingCurrency,
      reportingFramework: created.reportingFramework,
      locale: created.locale,
      memberCount: 0,
    };
  }

  async addMember(
    organisationId: string,
    groupId: string,
    input: AddConsolidationMemberInput,
  ) {
    const group = await this.prisma.consolidationGroup.findFirst({
      where: { id: groupId, organisationId },
    });
    if (!group) throw new NotFoundException('Consolidation group not found');

    const entity = await this.prisma.entity.findFirst({
      where: { id: input.entityId, organisationId },
    });
    if (!entity) throw new NotFoundException('Entity not found in organisation');

    return this.prisma.consolidationMember.upsert({
      where: { groupId_entityId: { groupId, entityId: input.entityId } },
      create: {
        groupId,
        entityId: input.entityId,
        ownershipPctBps: input.ownershipPctBps,
        consolidationMethod: input.consolidationMethod,
      },
      update: {
        ownershipPctBps: input.ownershipPctBps,
        consolidationMethod: input.consolidationMethod,
      },
    });
  }

  async listIntercompany(
    organisationId: string,
    groupId: string,
  ): Promise<IntercompanyTxSummary[]> {
    const group = await this.prisma.consolidationGroup.findFirst({
      where: { id: groupId, organisationId },
    });
    if (!group) throw new NotFoundException('Consolidation group not found');

    const rows = await this.prisma.intercompanyTransaction.findMany({
      where: { groupId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      fromEntityId: r.fromEntityId,
      toEntityId: r.toEntityId,
      eliminationType: r.eliminationType,
      amountMinor: Number(r.amountMinor),
      currency: r.currency,
      eliminated: r.eliminated,
      description: r.description,
    }));
  }

  async createIntercompany(
    organisationId: string,
    groupId: string,
    userId: string,
    input: CreateIntercompanyInput,
  ): Promise<IntercompanyTxSummary> {
    const group = await this.prisma.consolidationGroup.findFirst({
      where: { id: groupId, organisationId },
    });
    if (!group) throw new NotFoundException('Consolidation group not found');

    const created = await this.prisma.intercompanyTransaction.create({
      data: {
        groupId,
        fromEntityId: input.fromEntityId,
        toEntityId: input.toEntityId,
        eliminationType: input.eliminationType,
        amountMinor: BigInt(input.amountMinor),
        currency: input.currency,
        eliminated: input.eliminated,
        description: input.description,
        createdById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'INTERCOMPANY_ELIMINATION_RECORDED',
        resourceType: 'IntercompanyTransaction',
        resourceId: created.id,
        metadata: {
          eliminationType: created.eliminationType,
          amountMinor: Number(created.amountMinor),
        },
      },
    });

    return {
      id: created.id,
      groupId: created.groupId,
      fromEntityId: created.fromEntityId,
      toEntityId: created.toEntityId,
      eliminationType: created.eliminationType,
      amountMinor: Number(created.amountMinor),
      currency: created.currency,
      eliminated: created.eliminated,
      description: created.description,
    };
  }

  async getConsolidatedReport(organisationId: string, groupId: string) {
    const group = await this.prisma.consolidationGroup.findFirst({
      where: { id: groupId, organisationId },
      include: {
        members: {
          include: {
            entity: {
              include: { _count: { select: { branches: true } } },
            },
          },
        },
        intercompanyTransactions: true,
      },
    });
    if (!group) throw new NotFoundException('Consolidation group not found');

    const fxRates = await this.prisma.fxRate.findMany({
      where: { organisationId, toCurrency: group.reportingCurrency },
      orderBy: { effectiveDate: 'desc' },
    });

    const getRateFor = (fromCurrency: string) => {
      if (fromCurrency === group.reportingCurrency) {
        return { closingRate: 1, averageRate: 1 };
      }
      const match = fxRates.find((r) => r.fromCurrency === fromCurrency);
      return match
        ? { closingRate: match.closingRate, averageRate: match.averageRate }
        : { closingRate: 1, averageRate: 1 };
    };

    const subsidiaries = [];
    for (const member of group.members) {
      const entries = await this.prisma.ledgerEntry.findMany({
        where: { entityId: member.entityId },
        include: { account: true },
      });

      let assetsMinor = 0;
      let liabilitiesMinor = 0;
      let equityMinor = 0;
      let revenueMinor = 0;
      let expensesMinor = 0;

      for (const e of entries) {
        const dr = Number(e.debitMinor);
        const cr = Number(e.creditMinor);
        switch (e.account.type) {
          case 'ASSET':
            assetsMinor += dr - cr;
            break;
          case 'LIABILITY':
            liabilitiesMinor += cr - dr;
            break;
          case 'EQUITY':
            equityMinor += cr - dr;
            break;
          case 'INCOME':
            revenueMinor += cr - dr;
            break;
          case 'EXPENSE':
            expensesMinor += dr - cr;
            break;
        }
      }

      const rate = getRateFor(member.entity.baseCurrency);
      subsidiaries.push({
        entityId: member.entity.id,
        entityName: member.entity.name,
        accountingFramework: member.entity.accountingFramework,
        legalJurisdiction: member.entity.legalJurisdiction,
        baseCurrency: member.entity.baseCurrency,
        branchCount: member.entity._count.branches,
        ownershipPctBps: member.ownershipPctBps,
        consolidationMethod: member.consolidationMethod as ConsolidationMethod,
        closingRate: rate.closingRate,
        averageRate: rate.averageRate,
        assetsMinor,
        liabilitiesMinor,
        equityMinor,
        revenueMinor,
        expensesMinor,
      });
    }

    const intercompany = group.intercompanyTransactions.map((ic) => {
      const rate = getRateFor(ic.currency);
      return {
        eliminationType: ic.eliminationType as EliminationType,
        amountMinorInReportingCurrency: translateAmountMinor(
          Number(ic.amountMinor),
          rate.closingRate,
        ),
        eliminated: ic.eliminated,
      };
    });

    const report = buildConsolidatedGroupReport({
      reportingCurrency: group.reportingCurrency,
      subsidiaries,
      intercompany,
    });

    const todayIso = new Date().toISOString().slice(0, 10);
    return {
      groupId: group.id,
      groupName: group.name,
      reportingFramework: group.reportingFramework,
      locale: group.locale,
      localizedReportDate: formatLocalizedDate(todayIso, group.locale),
      ...report,
    };
  }
}
