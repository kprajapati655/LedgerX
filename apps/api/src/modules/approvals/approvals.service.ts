import { Injectable, NotFoundException } from '@nestjs/common';
import type { ApprovalRequestSummary } from '@ledgerx/shared';
import type { CreateApprovalInput, DecideApprovalInput } from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ApprovalsService {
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

  async listApprovals(
    organisationId: string,
    entityId: string,
  ): Promise<ApprovalRequestSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.approvalRequest.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      approvalType: r.approvalType as ApprovalRequestSummary['approvalType'],
      referenceCode: r.referenceCode,
      summary: r.summary,
      status: r.status as ApprovalRequestSummary['status'],
      requestedById: r.requestedById,
      decidedById: r.decidedById,
      decisionRemarks: r.decisionRemarks,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createApproval(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const created = await this.prisma.approvalRequest.create({
      data: {
        entityId,
        approvalType: input.approvalType,
        referenceCode: input.referenceCode,
        summary: input.summary,
        status: 'PENDING',
        requestedById: userId,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: 'APPROVAL_REQUESTED',
        resourceType: 'ApprovalRequest',
        resourceId: created.id,
        metadata: {
          approvalType: created.approvalType,
          referenceCode: created.referenceCode,
        },
      },
    });

    return {
      id: created.id,
      entityId: created.entityId,
      approvalType: created.approvalType as ApprovalRequestSummary['approvalType'],
      referenceCode: created.referenceCode,
      summary: created.summary,
      status: created.status as ApprovalRequestSummary['status'],
      requestedById: created.requestedById,
      decidedById: created.decidedById,
      decisionRemarks: created.decisionRemarks,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async decideApproval(
    organisationId: string,
    entityId: string,
    approvalId: string,
    userId: string,
    input: DecideApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const existing = await this.prisma.approvalRequest.findFirst({
      where: { id: approvalId, entityId },
    });
    if (!existing) {
      throw new NotFoundException('Approval request not found');
    }

    const updated = await this.prisma.approvalRequest.update({
      where: { id: existing.id },
      data: {
        status: input.status,
        decidedById: userId,
        decisionRemarks: input.decisionRemarks,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        organisationId,
        userId,
        action: `APPROVAL_${input.status}`,
        resourceType: 'ApprovalRequest',
        resourceId: updated.id,
        metadata: {
          referenceCode: updated.referenceCode,
          decisionRemarks: updated.decisionRemarks,
        },
      },
    });

    return {
      id: updated.id,
      entityId: updated.entityId,
      approvalType: updated.approvalType as ApprovalRequestSummary['approvalType'],
      referenceCode: updated.referenceCode,
      summary: updated.summary,
      status: updated.status as ApprovalRequestSummary['status'],
      requestedById: updated.requestedById,
      decidedById: updated.decidedById,
      decisionRemarks: updated.decisionRemarks,
      createdAt: updated.createdAt.toISOString(),
    };
  }
}
