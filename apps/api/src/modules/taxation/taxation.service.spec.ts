import { describe, expect, it, vi } from 'vitest';
import { TaxationService } from './taxation.service';

describe('TaxationService', () => {
  it('increments versionNumber when creating a new tax rule version', async () => {
    const createMock = vi.fn().mockResolvedValue({
      id: 'rule-2',
      jurisdiction: 'IN',
      taxCategory: 'GST',
      ruleCode: 'IN_GST_18',
      title: 'India GST 18% Revised',
      versionNumber: 2,
      rateBps: 1800,
      thresholdMinor: BigInt(0),
      effectiveFrom: new Date('2026-04-01T00:00:00.000Z'),
      effectiveTo: null,
      isActive: true,
    });
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      taxRule: {
        count: vi.fn().mockResolvedValue(8),
        findFirst: vi.fn().mockResolvedValue({ versionNumber: 1 }),
        create: createMock,
      },
      auditLog: { create: vi.fn().mockResolvedValue({ id: 'log-1' }) },
    } as never;

    const service = new TaxationService(prisma);
    const created = await service.createRuleVersion('org-1', 'ent-1', 'user-1', {
      jurisdiction: 'IN',
      taxCategory: 'GST',
      ruleCode: 'IN_GST_18',
      title: 'India GST 18% Revised',
      rateBps: 1800,
      thresholdMinor: 0,
      effectiveFrom: '2026-04-01',
    });

    expect(created.versionNumber).toBe(2);
    expect(createMock.mock.calls[0]?.[0]?.data.versionNumber).toBe(2);
  });

  it('computes intra-state CGST + SGST from active versioned rule', async () => {
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      taxRule: {
        count: vi.fn().mockResolvedValue(8),
        findMany: vi.fn().mockResolvedValue([
          {
            ruleCode: 'IN_GST_18',
            jurisdiction: 'IN',
            taxCategory: 'GST',
            title: 'India GST 18%',
            versionNumber: 1,
            rateBps: 1800,
            thresholdMinor: BigInt(0),
            effectiveFrom: new Date('2017-07-01T00:00:00.000Z'),
            effectiveTo: null,
            isActive: true,
          },
        ]),
      },
      taxTransaction: {
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'tx-1',
          ...data,
        })),
      },
      auditLog: { create: vi.fn().mockResolvedValue({ id: 'log-1' }) },
    } as never;

    const service = new TaxationService(prisma);
    const tx = await service.createTransaction('org-1', 'ent-1', 'user-1', {
      ruleCode: 'IN_GST_18',
      jurisdiction: 'IN',
      transactionDate: '2026-06-01',
      counterpartyName: 'Acme Suppliers',
      counterpartyTaxId: '27AAAAA0000A1Z5',
      taxableAmountMinor: 100_000,
      supplierStateCode: 'MH',
      recipientStateCode: 'MH',
      itcEligible: true,
    });

    expect(tx.cgstMinor).toBe(9_000);
    expect(tx.sgstMinor).toBe(9_000);
    expect(tx.igstMinor).toBe(0);
    expect(tx.totalTaxMinor).toBe(18_000);
  });
});
