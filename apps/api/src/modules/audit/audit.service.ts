import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  GENESIS_AUDIT_HASH,
  computeAuditLogHash,
  computeMateriality,
  computeSampleSize,
  evaluateAuditOpinion,
  evaluateRiskAssessment,
  verifyAuditLogChain,
} from '@ledgerx/reporting-core';
import type {
  AuditEngagementSummary,
  AuditLogVerificationSummary,
} from '@ledgerx/shared';
import type {
  CreateAuditEngagementInput,
  CreateAuditObservationInput,
  CreateAuditProgrammeItemInput,
  CreateAuditReportInput,
  CreateAuditRiskInput,
  CreateAuditWorkingPaperInput,
  RespondAuditObservationInput,
  UpdateAuditProgrammeItemInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuditService {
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

  private async appendChainedAuditLog(params: {
    organisationId: string;
    userId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    metadata?: Record<string, unknown>;
  }) {
    const latest = await this.prisma.auditLog.findFirst({
      where: {
        organisationId: params.organisationId,
        entryHash: { not: null },
      },
      orderBy: { sequenceNumber: 'desc' },
    });

    const sequenceNumber = (latest?.sequenceNumber ?? 0) + 1;
    const previousHash = latest?.entryHash ?? GENESIS_AUDIT_HASH;
    const createdAt = new Date();
    const metadata = params.metadata ?? null;

    const entryHash = computeAuditLogHash({
      sequenceNumber,
      previousHash,
      organisationId: params.organisationId,
      userId: params.userId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      metadata,
      createdAtIso: createdAt.toISOString(),
    });

    return this.prisma.auditLog.create({
      data: {
        organisationId: params.organisationId,
        userId: params.userId,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        metadata:
          metadata === null
            ? Prisma.JsonNull
            : (metadata as Prisma.InputJsonValue),
        sequenceNumber,
        previousHash,
        entryHash,
        createdAt,
      },
    });
  }

  async listEngagements(
    organisationId: string,
    entityId: string,
  ): Promise<AuditEngagementSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.auditEngagement.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      entityId: row.entityId,
      title: row.title,
      scopeSummary: row.scopeSummary,
      materialityBenchmark:
        row.materialityBenchmark as AuditEngagementSummary['materialityBenchmark'],
      benchmarkAmountMinor: Number(row.benchmarkAmountMinor),
      overallMaterialityMinor: Number(row.overallMaterialityMinor),
      performanceMaterialityMinor: Number(row.performanceMaterialityMinor),
      clearlyTrivialMinor: Number(row.clearlyTrivialMinor),
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async createEngagement(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditEngagementInput,
  ): Promise<AuditEngagementSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const materiality = computeMateriality({
      benchmark: input.materialityBenchmark,
      benchmarkAmountMinor: input.benchmarkAmountMinor,
      percentageBps: input.percentageBps,
    });

    const created = await this.prisma.auditEngagement.create({
      data: {
        entityId,
        financialYearId: input.financialYearId ?? null,
        title: input.title,
        scopeSummary: input.scopeSummary,
        materialityBenchmark: input.materialityBenchmark,
        benchmarkAmountMinor: BigInt(materiality.benchmarkAmountMinor),
        overallMaterialityMinor: BigInt(materiality.overallMaterialityMinor),
        performanceMaterialityMinor: BigInt(
          materiality.performanceMaterialityMinor,
        ),
        clearlyTrivialMinor: BigInt(materiality.clearlyTrivialMinor),
        status: 'PLANNING',
        createdById: userId,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_ENGAGEMENT_CREATED',
      resourceType: 'AuditEngagement',
      resourceId: created.id,
      metadata: {
        title: created.title,
        overallMaterialityMinor: materiality.overallMaterialityMinor,
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      title: created.title,
      scopeSummary: created.scopeSummary,
      materialityBenchmark:
        created.materialityBenchmark as AuditEngagementSummary['materialityBenchmark'],
      benchmarkAmountMinor: Number(created.benchmarkAmountMinor),
      overallMaterialityMinor: Number(created.overallMaterialityMinor),
      performanceMaterialityMinor: Number(created.performanceMaterialityMinor),
      clearlyTrivialMinor: Number(created.clearlyTrivialMinor),
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async getEngagementWorkspace(
    organisationId: string,
    entityId: string,
    engagementId: string,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: engagementId, entityId },
      include: {
        riskAssessments: { orderBy: { createdAt: 'desc' } },
        programmeItems: { orderBy: { createdAt: 'asc' } },
        workingPapers: { orderBy: { createdAt: 'desc' } },
        observations: { orderBy: { createdAt: 'desc' } },
        reports: { orderBy: { issuedAt: 'desc' } },
      },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    return {
      id: engagement.id,
      entityId: engagement.entityId,
      title: engagement.title,
      scopeSummary: engagement.scopeSummary,
      materialityBenchmark: engagement.materialityBenchmark,
      benchmarkAmountMinor: Number(engagement.benchmarkAmountMinor),
      overallMaterialityMinor: Number(engagement.overallMaterialityMinor),
      performanceMaterialityMinor: Number(engagement.performanceMaterialityMinor),
      clearlyTrivialMinor: Number(engagement.clearlyTrivialMinor),
      status: engagement.status,
      createdAt: engagement.createdAt.toISOString(),
      riskAssessments: engagement.riskAssessments.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
      programmeItems: engagement.programmeItems.map((p) => ({
        ...p,
        populationValueMinor: Number(p.populationValueMinor),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      workingPapers: engagement.workingPapers.map((w) => ({
        ...w,
        createdAt: w.createdAt.toISOString(),
      })),
      observations: engagement.observations.map((o) => ({
        ...o,
        exceptionAmountMinor: Number(o.exceptionAmountMinor),
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
      })),
      reports: engagement.reports.map((rep) => ({
        ...rep,
        issuedAt: rep.issuedAt.toISOString(),
      })),
    };
  }

  async createRiskAssessment(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditRiskInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: input.engagementId, entityId },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    const evalResult = evaluateRiskAssessment({
      inherentRisk: input.inherentRisk,
      controlRisk: input.controlRisk,
    });

    const created = await this.prisma.auditRiskAssessment.create({
      data: {
        engagementId: input.engagementId,
        area: input.area,
        assertion: input.assertion,
        controlDesignEffective: input.controlDesignEffective,
        internalControlNotes: input.internalControlNotes,
        inherentRisk: input.inherentRisk,
        controlRisk: input.controlRisk,
        detectionRisk: evalResult.detectionRisk,
        auditApproach: evalResult.auditApproach,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_RISK_ASSESSED',
      resourceType: 'AuditRiskAssessment',
      resourceId: created.id,
      metadata: {
        area: created.area,
        detectionRisk: created.detectionRisk,
        auditApproach: created.auditApproach,
      },
    });

    return created;
  }

  async createProgrammeItem(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditProgrammeItemInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: input.engagementId, entityId },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    const sampling = computeSampleSize({
      populationCount: input.populationCount,
      populationValueMinor: input.populationValueMinor,
      overallMaterialityMinor: Number(engagement.overallMaterialityMinor),
      riskLevel: input.riskLevel,
      method: input.samplingMethod,
    });

    const created = await this.prisma.auditProgrammeItem.create({
      data: {
        engagementId: input.engagementId,
        procedureType: input.procedureType,
        area: input.area,
        procedureText: input.procedureText,
        samplingMethod: input.samplingMethod,
        populationCount: input.populationCount,
        populationValueMinor: BigInt(input.populationValueMinor),
        recommendedSampleSize: sampling.recommendedSampleSize,
        status: 'PLANNED',
      },
    });

    await this.prisma.auditEngagement.update({
      where: { id: engagement.id },
      data: { status: 'FIELDWORK' },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_PROGRAMME_ADDED',
      resourceType: 'AuditProgrammeItem',
      resourceId: created.id,
      metadata: {
        procedureType: created.procedureType,
        recommendedSampleSize: created.recommendedSampleSize,
      },
    });

    return {
      ...created,
      populationValueMinor: Number(created.populationValueMinor),
    };
  }

  async updateProgrammeItem(
    organisationId: string,
    entityId: string,
    userId: string,
    itemId: string,
    input: UpdateAuditProgrammeItemInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const item = await this.prisma.auditProgrammeItem.findFirst({
      where: { id: itemId, engagement: { entityId } },
    });
    if (!item) {
      throw new NotFoundException('Audit programme item not found');
    }

    const updated = await this.prisma.auditProgrammeItem.update({
      where: { id: item.id },
      data: {
        status: input.status,
        conclusion: input.conclusion,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_PROGRAMME_UPDATED',
      resourceType: 'AuditProgrammeItem',
      resourceId: updated.id,
      metadata: { status: updated.status },
    });

    return {
      ...updated,
      populationValueMinor: Number(updated.populationValueMinor),
    };
  }

  async createWorkingPaper(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditWorkingPaperInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: input.engagementId, entityId },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    const created = await this.prisma.auditWorkingPaper.create({
      data: {
        engagementId: input.engagementId,
        programmeItemId: input.programmeItemId ?? null,
        refCode: input.refCode,
        title: input.title,
        evidenceSummary: input.evidenceSummary,
        linkedVoucherId: input.linkedVoucherId ?? null,
        preparedById: userId,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_WORKING_PAPER_CREATED',
      resourceType: 'AuditWorkingPaper',
      resourceId: created.id,
      metadata: { refCode: created.refCode, title: created.title },
    });

    return created;
  }

  async createObservation(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditObservationInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: input.engagementId, entityId },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    const created = await this.prisma.auditObservation.create({
      data: {
        engagementId: input.engagementId,
        area: input.area,
        severity: input.severity,
        exceptionAmountMinor: BigInt(input.exceptionAmountMinor),
        observationText: input.observationText,
        status: 'OPEN',
        createdById: userId,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_OBSERVATION_LOGGED',
      resourceType: 'AuditObservation',
      resourceId: created.id,
      metadata: {
        area: created.area,
        exceptionAmountMinor: Number(created.exceptionAmountMinor),
      },
    });

    return {
      ...created,
      exceptionAmountMinor: Number(created.exceptionAmountMinor),
    };
  }

  async respondToObservation(
    organisationId: string,
    entityId: string,
    userId: string,
    observationId: string,
    input: RespondAuditObservationInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const existing = await this.prisma.auditObservation.findFirst({
      where: { id: observationId, engagement: { entityId } },
    });
    if (!existing) {
      throw new NotFoundException('Audit observation not found');
    }

    const updated = await this.prisma.auditObservation.update({
      where: { id: existing.id },
      data: {
        managementResponse: input.managementResponse,
        status: input.status,
      },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_OBSERVATION_RESPONDED',
      resourceType: 'AuditObservation',
      resourceId: updated.id,
      metadata: { status: updated.status },
    });

    return {
      ...updated,
      exceptionAmountMinor: Number(updated.exceptionAmountMinor),
    };
  }

  async createReport(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAuditReportInput,
  ) {
    await this.assertEntityAccess(organisationId, entityId);
    const engagement = await this.prisma.auditEngagement.findFirst({
      where: { id: input.engagementId, entityId },
      include: { observations: true },
    });
    if (!engagement) {
      throw new NotFoundException('Audit engagement not found');
    }

    const totalUnadjustedExceptionsMinor = engagement.observations
      .filter((o) => o.status === 'OPEN' || o.status === 'RESPONDED')
      .reduce((acc, o) => acc + Number(o.exceptionAmountMinor), 0);

    const evaluation = evaluateAuditOpinion({
      overallMaterialityMinor: Number(engagement.overallMaterialityMinor),
      totalUnadjustedExceptionsMinor,
      pervasive: input.pervasive,
      scopeLimitation: input.scopeLimitation,
    });

    const report = await this.prisma.auditReport.create({
      data: {
        engagementId: engagement.id,
        opinionType: evaluation.opinionType,
        basisForOpinion: input.basisForOpinion,
        keyAuditMatters: input.keyAuditMatters,
        issuedById: userId,
      },
    });

    await this.prisma.auditEngagement.update({
      where: { id: engagement.id },
      data: { status: 'COMPLETED' },
    });

    await this.appendChainedAuditLog({
      organisationId,
      userId,
      action: 'AUDIT_REPORT_ISSUED',
      resourceType: 'AuditReport',
      resourceId: report.id,
      metadata: {
        opinionType: report.opinionType,
        totalUnadjustedExceptionsMinor,
      },
    });

    return {
      ...report,
      evaluation,
    };
  }

  async verifyTamperEvidentLogs(
    organisationId: string,
    entityId: string,
  ): Promise<
    AuditLogVerificationSummary & {
      recentLogs: Array<{
        id: string;
        sequenceNumber: number | null;
        action: string;
        resourceType: string;
        resourceId: string;
        entryHash: string | null;
        previousHash: string | null;
        createdAt: string;
      }>;
    }
  > {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.auditLog.findMany({
      where: { organisationId },
      orderBy: [{ sequenceNumber: 'asc' }, { createdAt: 'asc' }],
    });

    const verification = verifyAuditLogChain(
      rows.map((row) => ({
        id: row.id,
        sequenceNumber: row.sequenceNumber ?? 0,
        previousHash: row.previousHash ?? GENESIS_AUDIT_HASH,
        organisationId: row.organisationId,
        userId: row.userId,
        action: row.action,
        resourceType: row.resourceType,
        resourceId: row.resourceId,
        metadata: row.metadata ?? null,
        createdAtIso: row.createdAt.toISOString(),
        entryHash: row.entryHash,
      })),
    );

    const recentLogs = [...rows]
      .reverse()
      .slice(0, 20)
      .map((r) => ({
        id: r.id,
        sequenceNumber: r.sequenceNumber,
        action: r.action,
        resourceType: r.resourceType,
        resourceId: r.resourceId,
        entryHash: r.entryHash,
        previousHash: r.previousHash,
        createdAt: r.createdAt.toISOString(),
      }));

    return {
      ...verification,
      recentLogs,
    };
  }
}
