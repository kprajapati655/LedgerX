import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { AdjustmentsService } from './adjustments.service';

describe('AdjustmentsService invariants', () => {
  it('rejects duplicate adjustment run for the same schedule and period', async () => {
    const mockPrisma = {
      entity: {
        findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }),
      },
      adjustmentSchedule: {
        findFirst: async () => ({
          id: 'sched-1',
          entityId: 'ent-1',
          name: 'Laptops SLM',
          isActive: true,
          runs: [{ accountingPeriodId: 'per-1' }],
        }),
      },
      accountingPeriod: {
        findFirst: async () => ({
          id: 'per-1',
          label: 'Apr 2026',
          status: 'OPEN',
        }),
      },
    } as unknown as PrismaService;

    const service = new AdjustmentsService(mockPrisma);

    await expect(
      service.runAdjustmentForPeriod('org-1', 'ent-1', 'sched-1', 'user-1', {
        accountingPeriodId: 'per-1',
        entryDate: '2026-04-30',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks running an adjustment into a LOCKED period', async () => {
    const mockPrisma = {
      entity: {
        findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }),
      },
      adjustmentSchedule: {
        findFirst: async () => ({
          id: 'sched-1',
          entityId: 'ent-1',
          name: 'Prepaid Insurance',
          isActive: true,
          runs: [],
        }),
      },
      accountingPeriod: {
        findFirst: async () => ({
          id: 'per-1',
          label: 'Apr 2026',
          status: 'LOCKED',
        }),
      },
    } as unknown as PrismaService;

    const service = new AdjustmentsService(mockPrisma);

    await expect(
      service.runAdjustmentForPeriod('org-1', 'ent-1', 'sched-1', 'user-1', {
        accountingPeriodId: 'per-1',
        entryDate: '2026-04-30',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
