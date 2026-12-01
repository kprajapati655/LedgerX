import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { VoucherLabService } from './voucher-lab.service';

describe('VoucherLabService', () => {
  it('strictly blocks posting a source document whose extraction is unverified', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }) },
      sourceDocument: {
        findFirst: async () => ({
          id: 'doc-1',
          entityId: 'ent-1',
          extractionVerified: false,
          status: 'EXTRACTED',
          postedVoucherId: null,
        }),
      },
    } as unknown as PrismaService;

    const service = new VoucherLabService(mockPrisma);

    await expect(
      service.postDocumentToVoucher('org-1', 'ent-1', 'doc-1', 'user-1', {
        accountingPeriodId: 'per-1',
        voucherType: 'SALES',
        entryDate: '2026-04-15',
        narration: 'Sales invoice posting',
        lines: [
          { accountId: 'acc-ar', debitMinor: 118000, creditMinor: 0 },
          { accountId: 'acc-rev', debitMinor: 0, creditMinor: 118000 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
