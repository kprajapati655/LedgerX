import { describe, expect, it, vi } from 'vitest';
import { ApprovalsService } from './approvals.service';

describe('ApprovalsService', () => {
  it('creates and approves a governance approval request with AuditLog', async () => {
    const auditCreate = vi.fn().mockResolvedValue({ id: 'log-1' });
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      approvalRequest: {
        create: vi.fn().mockResolvedValue({
          id: 'apr-1',
          entityId: 'ent-1',
          approvalType: 'PERIOD_CLOSE',
          referenceCode: 'FY26-P12',
          summary: 'Close Dec 2026 accounting period',
          status: 'PENDING',
          requestedById: 'user-1',
          decidedById: null,
          decisionRemarks: '',
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        }),
        findFirst: vi.fn().mockResolvedValue({ id: 'apr-1', entityId: 'ent-1' }),
        update: vi.fn().mockResolvedValue({
          id: 'apr-1',
          entityId: 'ent-1',
          approvalType: 'PERIOD_CLOSE',
          referenceCode: 'FY26-P12',
          summary: 'Close Dec 2026 accounting period',
          status: 'APPROVED',
          requestedById: 'user-1',
          decidedById: 'user-2',
          decisionRemarks: 'Reconciled and approved',
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        }),
      },
      auditLog: { create: auditCreate },
    } as never;

    const service = new ApprovalsService(prisma);
    const created = await service.createApproval('org-1', 'ent-1', 'user-1', {
      approvalType: 'PERIOD_CLOSE',
      referenceCode: 'FY26-P12',
      summary: 'Close Dec 2026 accounting period',
    });
    expect(created.status).toBe('PENDING');

    const decided = await service.decideApproval(
      'org-1',
      'ent-1',
      'apr-1',
      'user-2',
      { status: 'APPROVED', decisionRemarks: 'Reconciled and approved' },
    );
    expect(decided.status).toBe('APPROVED');
    expect(auditCreate).toHaveBeenCalledTimes(2);
  });
});
