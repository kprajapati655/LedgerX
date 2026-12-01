import { describe, expect, it, vi } from 'vitest';
import { BusinessService } from './business.service';

describe('BusinessService', () => {
  it('posts a balanced accounting voucher when creating a Sales Bill', async () => {
    const voucherCreate = vi.fn().mockResolvedValue({ id: 'vch-101' });
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      accountingPeriod: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'per-1',
          financialYearId: 'fy-1',
        }),
      },
      account: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'acc-ar', name: 'Accounts Receivable', type: 'ASSET' },
          { id: 'acc-sales', name: 'Sales Revenue', type: 'INCOME' },
        ]),
      },
      voucher: { create: voucherCreate },
      businessOrder: {
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'ord-1',
          ...data,
          paidMinor: BigInt(0),
        })),
      },
      businessParty: { update: vi.fn().mockResolvedValue({}) },
    } as never;

    const service = new BusinessService(prisma);
    const order = await service.createOrder('org-1', 'ent-1', 'user-1', {
      partyId: 'party-1',
      orderKind: 'SALES_BILL',
      orderNumber: 'SB-001',
      orderDate: '2026-12-01',
      totalMinor: 25_000,
      postToAccounting: true,
    });

    expect(order.linkedVoucherId).toBe('vch-101');
    expect(voucherCreate).toHaveBeenCalledTimes(1);
    const vchData = voucherCreate.mock.calls[0]?.[0]?.data;
    expect(vchData.totalDebitMinor).toBe(BigInt(25_000));
    expect(vchData.totalCreditMinor).toBe(BigInt(25_000));
  });

  it('creates inventory item using FIFO stock valuation', async () => {
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      inventoryItem: {
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'inv-1',
          ...data,
        })),
      },
    } as never;

    const service = new BusinessService(prisma);
    const item = await service.createInventoryItem('org-1', 'ent-1', {
      warehouseId: 'wh-1',
      sku: 'SKU-100',
      name: 'Widget A',
      valuationMethod: 'FIFO',
      qtyOnHand: 20,
      unitCostMinor: 1500,
    });

    expect(item.qtyOnHand).toBe(20);
    expect(item.totalValueMinor).toBe(30_000);
  });
});
