import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildFinancialStatementPackage,
  type FinancialStatementPackage,
  type StatementLineCategory,
} from '@ledgerx/reporting-core';
import type {
  AccountMappingSummary,
  AccountTypeCode,
  DisclosureNoteSummary,
} from '@ledgerx/shared';
import type {
  UpsertAccountMappingInput,
  UpsertDisclosureNoteInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';
import { TrialBalanceService } from '../trial-balance/trial-balance.service';

@Injectable()
export class FinancialStatementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trialBalanceService: TrialBalanceService,
  ) {}

  async getStudioPackage(
    organisationId: string,
    entityId: string,
    asOfDate?: string,
  ): Promise<FinancialStatementPackage> {
    await this.assertEntityInOrg(organisationId, entityId);

    const [trialBalance, mappings, notes] = await Promise.all([
      this.trialBalanceService.getTrialBalance(organisationId, entityId, asOfDate),
      this.prisma.accountMapping.findMany({ where: { entityId } }),
      this.prisma.disclosureNote.findMany({
        where: { entityId },
        orderBy: { noteKey: 'asc' },
      }),
    ]);

    return buildFinancialStatementPackage(
      trialBalance,
      mappings.map((m) => ({
        accountId: m.accountId,
        lineCategory: m.lineCategory as StatementLineCategory,
        noteNumber: m.noteNumber,
      })),
      notes.map((n) => ({
        noteKey: n.noteKey,
        title: n.title,
        content: n.content,
      })),
    );
  }

  async listMappings(
    organisationId: string,
    entityId: string,
  ): Promise<AccountMappingSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.accountMapping.findMany({
      where: { entityId },
      include: {
        account: {
          select: { code: true, name: true, type: true },
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { account: { code: 'asc' } }],
    });

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      accountId: r.accountId,
      accountCode: r.account.code,
      accountName: r.account.name,
      accountType: r.account.type as AccountTypeCode,
      lineCategory: r.lineCategory,
      noteNumber: r.noteNumber,
      displayOrder: r.displayOrder,
    }));
  }

  async upsertMapping(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertAccountMappingInput,
  ): Promise<AccountMappingSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const account = await this.prisma.account.findFirst({
      where: { id: input.accountId, entityId },
    });
    if (!account) {
      throw new NotFoundException('Account not found in entity');
    }

    const saved = await this.prisma.$transaction(async (tx) => {
      const mapping = await tx.accountMapping.upsert({
        where: { accountId: input.accountId },
        update: {
          lineCategory: input.lineCategory,
          noteNumber: input.noteNumber ?? null,
          displayOrder: input.displayOrder,
        },
        create: {
          entityId,
          accountId: input.accountId,
          lineCategory: input.lineCategory,
          noteNumber: input.noteNumber ?? null,
          displayOrder: input.displayOrder,
        },
        include: {
          account: { select: { code: true, name: true, type: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ACCOUNT_MAPPING_UPSERTED',
          resourceType: 'AccountMapping',
          resourceId: mapping.id,
          metadata: {
            entityId,
            accountId: input.accountId,
            lineCategory: input.lineCategory,
          },
        },
      });

      return mapping;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      accountId: saved.accountId,
      accountCode: saved.account.code,
      accountName: saved.account.name,
      accountType: saved.account.type as AccountTypeCode,
      lineCategory: saved.lineCategory,
      noteNumber: saved.noteNumber,
      displayOrder: saved.displayOrder,
    };
  }

  async upsertNote(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertDisclosureNoteInput,
  ): Promise<DisclosureNoteSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const saved = await this.prisma.$transaction(async (tx) => {
      const note = await tx.disclosureNote.upsert({
        where: {
          entityId_noteKey: { entityId, noteKey: input.noteKey },
        },
        update: {
          title: input.title,
          content: input.content,
          updatedBy: userId,
        },
        create: {
          entityId,
          noteKey: input.noteKey,
          title: input.title,
          content: input.content,
          updatedBy: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'DISCLOSURE_NOTE_UPSERTED',
          resourceType: 'DisclosureNote',
          resourceId: note.id,
          metadata: { entityId, noteKey: note.noteKey },
        },
      });

      return note;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      noteKey: saved.noteKey,
      title: saved.title,
      content: saved.content,
      updatedAt: saved.updatedAt.toISOString(),
    };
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
