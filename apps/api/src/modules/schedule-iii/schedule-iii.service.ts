import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildScheduleIIIStatementPackage,
  type CompanyClassification,
  type CompanyComplianceProfileInput,
  type ScheduleIIIDivision,
  type ScheduleIIIStatementPackage,
  type StatementLineCategory,
} from '@ledgerx/reporting-core';
import type {
  CaroClauseAssessmentSummary,
  EntityComplianceProfileSummary,
} from '@ledgerx/shared';
import type {
  UpsertCaroClauseInput,
  UpsertComplianceProfileInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';
import { TrialBalanceService } from '../trial-balance/trial-balance.service';

@Injectable()
export class ScheduleIiiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trialBalanceService: TrialBalanceService,
  ) {}

  async getProfile(
    organisationId: string,
    entityId: string,
  ): Promise<EntityComplianceProfileSummary | null> {
    await this.assertEntityInOrg(organisationId, entityId);

    const row = await this.prisma.entityComplianceProfile.findUnique({
      where: { entityId },
    });
    if (!row) return null;

    return {
      id: row.id,
      entityId: row.entityId,
      division: row.division as ScheduleIIIDivision,
      amendmentVersion: row.amendmentVersion,
      companyType: row.companyType as CompanyClassification,
      isIndAsApplicable: row.isIndAsApplicable,
      isNbfc: row.isNbfc,
      isSmallCompany: row.isSmallCompany,
      paidUpCapitalAndReservesMinor: Number(row.paidUpCapitalAndReservesMinor),
      totalBorrowingsMinor: Number(row.totalBorrowingsMinor),
      turnoverMinor: Number(row.turnoverMinor),
    };
  }

  async upsertProfile(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertComplianceProfileInput,
  ): Promise<EntityComplianceProfileSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const saved = await this.prisma.$transaction(async (tx) => {
      const profile = await tx.entityComplianceProfile.upsert({
        where: { entityId },
        update: {
          division: input.division,
          amendmentVersion: input.amendmentVersion,
          companyType: input.companyType,
          isIndAsApplicable: input.isIndAsApplicable,
          isNbfc: input.isNbfc,
          isSmallCompany: input.isSmallCompany,
          paidUpCapitalAndReservesMinor: BigInt(
            input.paidUpCapitalAndReservesMinor,
          ),
          totalBorrowingsMinor: BigInt(input.totalBorrowingsMinor),
          turnoverMinor: BigInt(input.turnoverMinor),
          updatedBy: userId,
        },
        create: {
          entityId,
          division: input.division,
          amendmentVersion: input.amendmentVersion,
          companyType: input.companyType,
          isIndAsApplicable: input.isIndAsApplicable,
          isNbfc: input.isNbfc,
          isSmallCompany: input.isSmallCompany,
          paidUpCapitalAndReservesMinor: BigInt(
            input.paidUpCapitalAndReservesMinor,
          ),
          totalBorrowingsMinor: BigInt(input.totalBorrowingsMinor),
          turnoverMinor: BigInt(input.turnoverMinor),
          updatedBy: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'SCHEDULE_III_PROFILE_UPDATED',
          resourceType: 'EntityComplianceProfile',
          resourceId: profile.id,
          metadata: {
            entityId,
            division: profile.division,
            companyType: profile.companyType,
          },
        },
      });

      return profile;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      division: saved.division as ScheduleIIIDivision,
      amendmentVersion: saved.amendmentVersion,
      companyType: saved.companyType as CompanyClassification,
      isIndAsApplicable: saved.isIndAsApplicable,
      isNbfc: saved.isNbfc,
      isSmallCompany: saved.isSmallCompany,
      paidUpCapitalAndReservesMinor: Number(saved.paidUpCapitalAndReservesMinor),
      totalBorrowingsMinor: Number(saved.totalBorrowingsMinor),
      turnoverMinor: Number(saved.turnoverMinor),
    };
  }

  async generateStatements(
    organisationId: string,
    entityId: string,
    divisionOverride?: ScheduleIIIDivision,
    asOfDate?: string,
    comparativeAsOfDate?: string,
  ): Promise<ScheduleIIIStatementPackage> {
    const entity = await this.assertEntityInOrg(organisationId, entityId);

    const [profileRow, currentTb, comparativeTb, mappings, notes] =
      await Promise.all([
        this.prisma.entityComplianceProfile.findUnique({ where: { entityId } }),
        this.trialBalanceService.getTrialBalance(
          organisationId,
          entityId,
          asOfDate,
        ),
        comparativeAsOfDate
          ? this.trialBalanceService.getTrialBalance(
              organisationId,
              entityId,
              comparativeAsOfDate,
            )
          : Promise.resolve(null),
        this.prisma.accountMapping.findMany({ where: { entityId } }),
        this.prisma.disclosureNote.findMany({ where: { entityId } }),
      ]);

    const profile: CompanyComplianceProfileInput = profileRow
      ? {
          companyType: profileRow.companyType as CompanyClassification,
          isIndAsApplicable: profileRow.isIndAsApplicable,
          isNbfc: profileRow.isNbfc,
          isSmallCompany: profileRow.isSmallCompany,
          paidUpCapitalAndReservesMinor: Number(
            profileRow.paidUpCapitalAndReservesMinor,
          ),
          totalBorrowingsMinor: Number(profileRow.totalBorrowingsMinor),
          turnoverMinor: Number(profileRow.turnoverMinor),
        }
      : {
          companyType: 'PRIVATE',
          isIndAsApplicable: entity.accountingFramework === 'IND_AS',
          isNbfc: false,
          isSmallCompany: false,
          paidUpCapitalAndReservesMinor: 0,
          totalBorrowingsMinor: 0,
          turnoverMinor: 0,
        };

    const division: ScheduleIIIDivision =
      divisionOverride ??
      (profileRow?.division as ScheduleIIIDivision | undefined) ??
      (entity.accountingFramework === 'IND_AS' ? 'DIVISION_II' : 'DIVISION_I');

    return buildScheduleIIIStatementPackage({
      division,
      amendmentVersion: profileRow?.amendmentVersion ?? 'MCA-2021',
      profile,
      currentTrialBalance: currentTb,
      comparativeTrialBalance: comparativeTb,
      mappings: mappings.map((m) => ({
        accountId: m.accountId,
        lineCategory: m.lineCategory as StatementLineCategory,
        noteNumber: m.noteNumber,
      })),
      disclosureNotes: notes.map((n) => ({
        noteKey: n.noteKey,
        title: n.title,
        content: n.content,
      })),
    });
  }

  async listCaroAssessments(
    organisationId: string,
    entityId: string,
  ): Promise<CaroClauseAssessmentSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.caroClauseAssessment.findMany({
      where: { entityId },
      orderBy: { clauseNumber: 'asc' },
    });

    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      clauseNumber: r.clauseNumber,
      title: r.title,
      status: r.status as 'COMPLIANT' | 'EXCEPTION' | 'NOT_APPLICABLE',
      remarks: r.remarks,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async upsertCaroAssessment(
    organisationId: string,
    entityId: string,
    userId: string,
    input: UpsertCaroClauseInput,
  ): Promise<CaroClauseAssessmentSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const saved = await this.prisma.$transaction(async (tx) => {
      const row = await tx.caroClauseAssessment.upsert({
        where: {
          entityId_clauseNumber: {
            entityId,
            clauseNumber: input.clauseNumber,
          },
        },
        update: {
          title: input.title,
          status: input.status,
          remarks: input.remarks,
          updatedBy: userId,
        },
        create: {
          entityId,
          clauseNumber: input.clauseNumber,
          title: input.title,
          status: input.status,
          remarks: input.remarks,
          updatedBy: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'CARO_CLAUSE_ASSESSED',
          resourceType: 'CaroClauseAssessment',
          resourceId: row.id,
          metadata: {
            entityId,
            clauseNumber: row.clauseNumber,
            status: row.status,
          },
        },
      });

      return row;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      clauseNumber: saved.clauseNumber,
      title: saved.title,
      status: saved.status as 'COMPLIANT' | 'EXCEPTION' | 'NOT_APPLICABLE',
      remarks: saved.remarks,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  private async assertEntityInOrg(organisationId: string, entityId: string) {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }
    return entity;
  }
}
