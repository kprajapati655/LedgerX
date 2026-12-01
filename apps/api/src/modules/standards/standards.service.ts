import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  compareFrameworksByTopic,
  searchStandards,
  type AccountingFramework,
  type FrameworkComparisonRow,
  type SourceVerificationStatus,
  type StandardBody,
  type StandardRecord,
} from '@ledgerx/standards-core';
import type { AccountingPolicySummary } from '@ledgerx/shared';
import type {
  CreateAccountingPolicyInput,
  CreateStandardInput,
  VerifyStandardInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

function mapStandardRow(row: {
  id: string;
  identifier: string;
  officialTitle: string;
  framework: string;
  body: string;
  topic: string;
  currentVersion: string;
  effectiveDate: Date;
  paragraphReference: string;
  sourceVerificationStatus: string;
  treatmentExplanation: string;
  officialSource: {
    publisher: string;
    documentTitle: string;
    url: string | null;
  };
  versions: Array<{
    version: string;
    effectiveDate: Date;
    paragraphReference: string;
    amendmentSummary: string;
    recognitionGuidance: string;
    measurementGuidance: string;
    presentationGuidance: string;
    disclosureRequirements: string;
  }>;
}): StandardRecord {
  return {
    id: row.id,
    identifier: row.identifier,
    officialTitle: row.officialTitle,
    framework: row.framework as AccountingFramework,
    body: row.body as StandardBody,
    topic: row.topic,
    currentVersion: row.currentVersion,
    effectiveDate: row.effectiveDate.toISOString().slice(0, 10),
    paragraphReference: row.paragraphReference,
    officialSource: {
      publisher: row.officialSource.publisher,
      documentTitle: row.officialSource.documentTitle,
      url: row.officialSource.url,
    },
    sourceVerificationStatus:
      row.sourceVerificationStatus as SourceVerificationStatus,
    treatmentExplanation: row.treatmentExplanation,
    versions: row.versions.map((v) => ({
      version: v.version,
      effectiveDate: v.effectiveDate.toISOString().slice(0, 10),
      paragraphReference: v.paragraphReference,
      amendmentSummary: v.amendmentSummary,
      recognitionGuidance: v.recognitionGuidance,
      measurementGuidance: v.measurementGuidance,
      presentationGuidance: v.presentationGuidance,
      disclosureRequirements: v.disclosureRequirements,
    })),
  };
}

@Injectable()
export class StandardsService {
  constructor(private readonly prisma: PrismaService) {}

  async listStandards(filter?: {
    query?: string;
    framework?: AccountingFramework;
    body?: StandardBody;
    verificationStatus?: SourceVerificationStatus;
  }): Promise<StandardRecord[]> {
    const rows = await this.prisma.standard.findMany({
      include: {
        officialSource: true,
        versions: { orderBy: { effectiveDate: 'desc' } },
      },
      orderBy: { identifier: 'asc' },
    });

    const mapped = rows.map(mapStandardRow);
    return searchStandards(mapped, filter);
  }

  async compareByTopic(topic?: string): Promise<FrameworkComparisonRow[]> {
    const all = await this.listStandards();
    return compareFrameworksByTopic(all, topic);
  }

  async createStandard(
    userId: string,
    input: CreateStandardInput,
  ): Promise<StandardRecord> {
    const existing = await this.prisma.standard.findUnique({
      where: { identifier: input.identifier },
    });
    if (existing) {
      throw new ConflictException(
        `Standard ${input.identifier} already exists`,
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const source = await tx.officialSource.create({
        data: {
          publisher: input.publisher,
          documentTitle: input.documentTitle,
          url: input.sourceUrl ?? null,
        },
      });

      const std = await tx.standard.create({
        data: {
          identifier: input.identifier,
          officialTitle: input.officialTitle,
          framework: input.framework,
          body: input.body,
          topic: input.topic,
          currentVersion: input.currentVersion,
          effectiveDate: new Date(`${input.effectiveDate}T00:00:00.000Z`),
          paragraphReference: input.paragraphReference,
          officialSourceId: source.id,
          sourceVerificationStatus: input.sourceVerificationStatus,
          treatmentExplanation: input.treatmentExplanation,
        },
        include: {
          officialSource: true,
          versions: true,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'STANDARD_REGISTERED',
          resourceType: 'Standard',
          resourceId: std.id,
          metadata: {
            identifier: std.identifier,
            sourceVerificationStatus: std.sourceVerificationStatus,
          },
        },
      });

      return std;
    });

    return mapStandardRow(created);
  }

  async updateVerificationStatus(
    standardId: string,
    userId: string,
    input: VerifyStandardInput,
  ): Promise<StandardRecord> {
    const existing = await this.prisma.standard.findUnique({
      where: { id: standardId },
    });
    if (!existing) {
      throw new NotFoundException('Standard not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const std = await tx.standard.update({
        where: { id: standardId },
        data: {
          sourceVerificationStatus: input.sourceVerificationStatus,
        },
        include: {
          officialSource: true,
          versions: { orderBy: { effectiveDate: 'desc' } },
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'STANDARD_VERIFICATION_UPDATED',
          resourceType: 'Standard',
          resourceId: std.id,
          metadata: {
            identifier: std.identifier,
            previousStatus: existing.sourceVerificationStatus,
            newStatus: std.sourceVerificationStatus,
          },
        },
      });

      return std;
    });

    return mapStandardRow(updated);
  }

  async listPolicies(
    organisationId: string,
    entityId: string,
  ): Promise<AccountingPolicySummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.accountingPolicy.findMany({
      where: { entityId },
      include: {
        standard: { select: { identifier: true, officialTitle: true } },
      },
      orderBy: { standard: { identifier: 'asc' } },
    });

    return rows.map((row) => ({
      id: row.id,
      entityId: row.entityId,
      standardId: row.standardId,
      standardIdentifier: row.standard.identifier,
      standardTitle: row.standard.officialTitle,
      policyTitle: row.policyTitle,
      policyText: row.policyText,
      effectiveDate: row.effectiveDate.toISOString().slice(0, 10),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async upsertPolicy(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAccountingPolicyInput,
  ): Promise<AccountingPolicySummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const standard = await this.prisma.standard.findUnique({
      where: { id: input.standardId },
    });
    if (!standard) {
      throw new NotFoundException('Standard not found');
    }

    const saved = await this.prisma.$transaction(async (tx) => {
      const policy = await tx.accountingPolicy.upsert({
        where: {
          entityId_standardId: { entityId, standardId: input.standardId },
        },
        update: {
          policyTitle: input.policyTitle,
          policyText: input.policyText,
          effectiveDate: new Date(`${input.effectiveDate}T00:00:00.000Z`),
          updatedBy: userId,
        },
        create: {
          entityId,
          standardId: input.standardId,
          policyTitle: input.policyTitle,
          policyText: input.policyText,
          effectiveDate: new Date(`${input.effectiveDate}T00:00:00.000Z`),
          updatedBy: userId,
        },
        include: {
          standard: { select: { identifier: true, officialTitle: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ACCOUNTING_POLICY_UPSERTED',
          resourceType: 'AccountingPolicy',
          resourceId: policy.id,
          metadata: {
            entityId,
            standardIdentifier: policy.standard.identifier,
          },
        },
      });

      return policy;
    });

    return {
      id: saved.id,
      entityId: saved.entityId,
      standardId: saved.standardId,
      standardIdentifier: saved.standard.identifier,
      standardTitle: saved.standard.officialTitle,
      policyTitle: saved.policyTitle,
      policyText: saved.policyText,
      effectiveDate: saved.effectiveDate.toISOString().slice(0, 10),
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
