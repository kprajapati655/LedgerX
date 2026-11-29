import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { VouchersService } from './vouchers.service';

describe('VouchersService invariants', () => {
  it('rejects unbalanced draft voucher before touching database', async () => {
    const mockPrisma = {
      entity: {
        findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }),
      },
    } as unknown as PrismaService;

    const service = new VouchersService(mockPrisma);

    await expect(
      service.createDraftVoucher('org-1', 'ent-1', 'user-1', {
        accountingPeriodId: 'per-1',
        voucherType: 'JOURNAL',
        entryDate: '2026-04-10',
        narration: 'Unbalanced voucher',
        lines: [
          { accountId: 'acc-1', debitMinor: 10000, creditMinor: 0 },
          { accountId: 'acc-2', debitMinor: 0, creditMinor: 9000 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks posting into a LOCKED accounting period', async () => {
    const mockPrisma = {
      entity: {
        findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }),
      },
      voucher: {
        findFirst: async () => ({
          id: 'v-1',
          entityId: 'ent-1',
          status: 'DRAFT',
          voucherType: 'JOURNAL',
          entryDate: new Date('2026-04-10T00:00:00.000Z'),
          narration: 'Locked period test',
          accountingPeriod: { id: 'per-1', label: 'Apr 2026', status: 'LOCKED' },
          lines: [],
        }),
      },
    } as unknown as PrismaService;

    const service = new VouchersService(mockPrisma);

    await expect(
      service.postVoucher('org-1', 'ent-1', 'v-1', 'user-1'),
    ).rejects.toThrow(BadRequestException);
  });
});
