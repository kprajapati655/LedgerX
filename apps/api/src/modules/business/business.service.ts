import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildBusinessVoucherDraft,
  computePartyAging,
  computeStockValuation,
  type BusinessOperationKind,
} from '@ledgerx/accounting-core';
import type {
  BusinessOrderSummary,
  BusinessPartySummary,
  FixedAssetSummary,
  InventoryItemSummary,
  PayrollRunSummary,
  ResponsibilityCentreSummary,
  TreasuryAccountSummary,
  WarehouseSummary,
} from '@ledgerx/shared';
import type {
  CreateBusinessOrderInput,
  CreateBusinessPartyInput,
  CreateFixedAssetInput,
  CreateInventoryItemInput,
  CreatePayrollRunInput,
  CreateResponsibilityCentreInput,
  CreateTreasuryAccountInput,
  CreateWarehouseInput,
  SettleBusinessOrderInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class BusinessService {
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

  private async tryPostAccountingVoucher(params: {
    entityId: string;
    userId: string;
    operation: BusinessOperationKind;
    amountMinor: number;
    narration: string;
    entryDate: Date;
    voucherType: 'JOURNAL' | 'SALES' | 'PURCHASE' | 'RECEIPT' | 'PAYMENT';
  }): Promise<string | null> {
    if (params.amountMinor <= 0) return null;

    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        financialYear: { entityId: params.entityId },
        status: 'OPEN',
      },
      orderBy: { startDate: 'desc' },
    });
    if (!period) return null;

    const accounts = await this.prisma.account.findMany({
      where: { entityId: params.entityId, isActive: true },
    });
    if (accounts.length < 2) return null;

    const draftLines = buildBusinessVoucherDraft({
      operation: params.operation,
      amountMinor: params.amountMinor,
      narration: params.narration,
    });

    const pickAccount = (
      keywords: readonly string[],
      fallbackType: string,
      excludeId?: string,
    ) => {
      const byKeyword = accounts.find(
        (a) =>
          a.id !== excludeId &&
          keywords.some((kw) => a.name.toUpperCase().includes(kw)),
      );
      if (byKeyword) return byKeyword;
      const byType = accounts.find(
        (a) => a.id !== excludeId && a.type === fallbackType,
      );
      return byType ?? accounts.find((a) => a.id !== excludeId) ?? accounts[0]!;
    };

    const drDraft = draftLines.find((d) => d.side === 'DEBIT')!;
    const crDraft = draftLines.find((d) => d.side === 'CREDIT')!;
    const drAccount = pickAccount(
      drDraft.preferredAccountKeywords,
      drDraft.fallbackAccountType,
    );
    const crAccount = pickAccount(
      crDraft.preferredAccountKeywords,
      crDraft.fallbackAccountType,
      drAccount.id,
    );

    const voucherNumber = `BUS-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const amt = BigInt(params.amountMinor);

    const voucher = await this.prisma.voucher.create({
      data: {
        entityId: params.entityId,
        financialYearId: period.financialYearId,
        accountingPeriodId: period.id,
        voucherNumber,
        voucherType: params.voucherType,
        entryDate: params.entryDate,
        narration: params.narration,
        status: 'POSTED',
        totalDebitMinor: amt,
        totalCreditMinor: amt,
        postedAt: new Date(),
        postedById: params.userId,
        createdById: params.userId,
        lines: {
          create: [
            {
              lineNumber: 1,
              accountId: drAccount.id,
              debitMinor: amt,
              creditMinor: BigInt(0),
              narration: drDraft.description,
            },
            {
              lineNumber: 2,
              accountId: crAccount.id,
              debitMinor: BigInt(0),
              creditMinor: amt,
              narration: crDraft.description,
            },
          ],
        },
      },
      include: { lines: { orderBy: { lineNumber: 'asc' } } },
    });

    if (voucher.lines && voucher.lines.length >= 2) {
      await this.prisma.ledgerEntry.createMany({
        data: [
          {
            entityId: params.entityId,
            accountingPeriodId: period.id,
            accountId: drAccount.id,
            voucherId: voucher.id,
            voucherLineId: voucher.lines[0]!.id,
            entryDate: params.entryDate,
            debitMinor: amt,
            creditMinor: BigInt(0),
          },
          {
            entityId: params.entityId,
            accountingPeriodId: period.id,
            accountId: crAccount.id,
            voucherId: voucher.id,
            voucherLineId: voucher.lines[1]!.id,
            entryDate: params.entryDate,
            debitMinor: BigInt(0),
            creditMinor: amt,
          },
        ],
      });
    }

    return voucher.id;
  }

  async listParties(
    organisationId: string,
    entityId: string,
  ): Promise<BusinessPartySummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.businessParty.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((p) => ({
      id: p.id,
      entityId: p.entityId,
      partyType: p.partyType as 'CUSTOMER' | 'VENDOR',
      name: p.name,
      taxId: p.taxId,
      creditLimitMinor: Number(p.creditLimitMinor),
      outstandingMinor: Number(p.outstandingMinor),
    }));
  }

  async createParty(
    organisationId: string,
    entityId: string,
    input: CreateBusinessPartyInput,
  ): Promise<BusinessPartySummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const created = await this.prisma.businessParty.create({
      data: {
        entityId,
        partyType: input.partyType,
        name: input.name,
        taxId: input.taxId,
        creditLimitMinor: BigInt(input.creditLimitMinor),
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      partyType: created.partyType as 'CUSTOMER' | 'VENDOR',
      name: created.name,
      taxId: created.taxId,
      creditLimitMinor: Number(created.creditLimitMinor),
      outstandingMinor: Number(created.outstandingMinor),
    };
  }

  async getAgingSummary(organisationId: string, entityId: string) {
    await this.assertEntityAccess(organisationId, entityId);
    const orders = await this.prisma.businessOrder.findMany({
      where: { entityId, status: { not: 'SETTLED' } },
    });
    const now = Date.now();
    const toItems = (kindPrefix: 'SALES' | 'PURCHASE') =>
      orders
        .filter((o) => o.orderKind.startsWith(kindPrefix))
        .map((o) => ({
          outstandingMinor: Math.max(
            0,
            Number(o.totalMinor) - Number(o.paidMinor),
          ),
          ageDays: Math.max(
            0,
            Math.floor((now - o.orderDate.getTime()) / (1000 * 60 * 60 * 24)),
          ),
        }));

    return {
      receivables: computePartyAging(toItems('SALES')),
      payables: computePartyAging(toItems('PURCHASE')),
    };
  }

  async listWarehouses(
    organisationId: string,
    entityId: string,
  ): Promise<WarehouseSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    return this.prisma.warehouse.findMany({
      where: { entityId },
      orderBy: { code: 'asc' },
    });
  }

  async createWarehouse(
    organisationId: string,
    entityId: string,
    input: CreateWarehouseInput,
  ): Promise<WarehouseSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    return this.prisma.warehouse.create({
      data: { entityId, code: input.code, name: input.name },
    });
  }

  async listInventory(
    organisationId: string,
    entityId: string,
  ): Promise<InventoryItemSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.inventoryItem.findMany({
      where: { entityId },
      orderBy: { sku: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      warehouseId: r.warehouseId,
      sku: r.sku,
      name: r.name,
      valuationMethod: r.valuationMethod as 'FIFO' | 'WEIGHTED_AVERAGE',
      qtyOnHand: r.qtyOnHand,
      totalValueMinor: Number(r.totalValueMinor),
    }));
  }

  async createInventoryItem(
    organisationId: string,
    entityId: string,
    input: CreateInventoryItemInput,
  ): Promise<InventoryItemSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const val = computeStockValuation(input.valuationMethod, [
      {
        type: 'IN',
        quantity: input.qtyOnHand,
        unitCostMinor: input.unitCostMinor,
      },
    ]);
    const created = await this.prisma.inventoryItem.create({
      data: {
        entityId,
        warehouseId: input.warehouseId,
        sku: input.sku,
        name: input.name,
        valuationMethod: input.valuationMethod,
        qtyOnHand: val.closingQty,
        totalValueMinor: BigInt(val.closingValueMinor),
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      warehouseId: created.warehouseId,
      sku: created.sku,
      name: created.name,
      valuationMethod: created.valuationMethod as 'FIFO' | 'WEIGHTED_AVERAGE',
      qtyOnHand: created.qtyOnHand,
      totalValueMinor: Number(created.totalValueMinor),
    };
  }

  async listOrders(
    organisationId: string,
    entityId: string,
  ): Promise<BusinessOrderSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.businessOrder.findMany({
      where: { entityId },
      orderBy: { orderDate: 'desc' },
    });
    return rows.map((o) => ({
      id: o.id,
      entityId: o.entityId,
      partyId: o.partyId,
      orderKind: o.orderKind as BusinessOrderSummary['orderKind'],
      orderNumber: o.orderNumber,
      orderDate: o.orderDate.toISOString().slice(0, 10),
      totalMinor: Number(o.totalMinor),
      paidMinor: Number(o.paidMinor),
      status: o.status as BusinessOrderSummary['status'],
      linkedVoucherId: o.linkedVoucherId,
    }));
  }

  async createOrder(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateBusinessOrderInput,
  ): Promise<BusinessOrderSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const orderDate = new Date(`${input.orderDate}T00:00:00.000Z`);
    const isBill =
      input.orderKind === 'SALES_BILL' || input.orderKind === 'PURCHASE_BILL';
    const isSale = input.orderKind.startsWith('SALES');

    let linkedVoucherId: string | null = null;
    if (input.postToAccounting && isBill) {
      linkedVoucherId = await this.tryPostAccountingVoucher({
        entityId,
        userId,
        operation: isSale ? 'SALE' : 'PURCHASE',
        amountMinor: input.totalMinor,
        narration: `${input.orderKind} ${input.orderNumber}`,
        entryDate: orderDate,
        voucherType: isSale ? 'SALES' : 'PURCHASE',
      });
    }

    const created = await this.prisma.businessOrder.create({
      data: {
        entityId,
        partyId: input.partyId,
        orderKind: input.orderKind,
        orderNumber: input.orderNumber,
        orderDate,
        totalMinor: BigInt(input.totalMinor),
        status: isBill ? 'BILLED' : 'OPEN',
        linkedVoucherId,
        createdById: userId,
      },
    });

    if (isBill) {
      await this.prisma.businessParty.update({
        where: { id: input.partyId },
        data: { outstandingMinor: { increment: BigInt(input.totalMinor) } },
      });
    }

    return {
      id: created.id,
      entityId: created.entityId,
      partyId: created.partyId,
      orderKind: created.orderKind as BusinessOrderSummary['orderKind'],
      orderNumber: created.orderNumber,
      orderDate: created.orderDate.toISOString().slice(0, 10),
      totalMinor: Number(created.totalMinor),
      paidMinor: Number(created.paidMinor),
      status: created.status as BusinessOrderSummary['status'],
      linkedVoucherId: created.linkedVoucherId,
    };
  }

  async settleOrder(
    organisationId: string,
    entityId: string,
    orderId: string,
    userId: string,
    input: SettleBusinessOrderInput,
  ): Promise<BusinessOrderSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const order = await this.prisma.businessOrder.findFirst({
      where: { id: orderId, entityId },
    });
    if (!order) throw new NotFoundException('Order not found');

    const isSale = order.orderKind.startsWith('SALES');
    const newPaid = Math.min(
      Number(order.totalMinor),
      Number(order.paidMinor) + input.amountMinor,
    );
    const newStatus =
      newPaid >= Number(order.totalMinor) ? 'SETTLED' : order.status;

    const voucherId = await this.tryPostAccountingVoucher({
      entityId,
      userId,
      operation: isSale ? 'RECEIPT' : 'PAYMENT',
      amountMinor: input.amountMinor,
      narration: `Settlement for ${order.orderNumber}`,
      entryDate: new Date(),
      voucherType: isSale ? 'RECEIPT' : 'PAYMENT',
    });

    const updated = await this.prisma.businessOrder.update({
      where: { id: order.id },
      data: {
        paidMinor: BigInt(newPaid),
        status: newStatus,
        linkedVoucherId: order.linkedVoucherId ?? voucherId,
      },
    });

    await this.prisma.businessParty.update({
      where: { id: order.partyId },
      data: { outstandingMinor: { decrement: BigInt(input.amountMinor) } },
    });

    if (input.treasuryAccountId) {
      await this.prisma.treasuryAccount.update({
        where: { id: input.treasuryAccountId },
        data: {
          balanceMinor: isSale
            ? { increment: BigInt(input.amountMinor) }
            : { decrement: BigInt(input.amountMinor) },
        },
      });
    }

    return {
      id: updated.id,
      entityId: updated.entityId,
      partyId: updated.partyId,
      orderKind: updated.orderKind as BusinessOrderSummary['orderKind'],
      orderNumber: updated.orderNumber,
      orderDate: updated.orderDate.toISOString().slice(0, 10),
      totalMinor: Number(updated.totalMinor),
      paidMinor: Number(updated.paidMinor),
      status: updated.status as BusinessOrderSummary['status'],
      linkedVoucherId: updated.linkedVoucherId,
    };
  }

  async listTreasuryAccounts(
    organisationId: string,
    entityId: string,
  ): Promise<TreasuryAccountSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.treasuryAccount.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((t) => ({
      id: t.id,
      entityId: t.entityId,
      accountKind: t.accountKind as 'CASH' | 'BANK',
      accountName: t.accountName,
      bankName: t.bankName,
      balanceMinor: Number(t.balanceMinor),
    }));
  }

  async createTreasuryAccount(
    organisationId: string,
    entityId: string,
    input: CreateTreasuryAccountInput,
  ): Promise<TreasuryAccountSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const created = await this.prisma.treasuryAccount.create({
      data: {
        entityId,
        accountKind: input.accountKind,
        accountName: input.accountName,
        bankName: input.bankName,
        balanceMinor: BigInt(input.openingBalanceMinor),
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      accountKind: created.accountKind as 'CASH' | 'BANK',
      accountName: created.accountName,
      bankName: created.bankName,
      balanceMinor: Number(created.balanceMinor),
    };
  }

  async listFixedAssets(
    organisationId: string,
    entityId: string,
  ): Promise<FixedAssetSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.fixedAssetItem.findMany({
      where: { entityId },
      orderBy: { acquisitionDate: 'desc' },
    });
    return rows.map((a) => ({
      id: a.id,
      entityId: a.entityId,
      assetCode: a.assetCode,
      name: a.name,
      acquisitionDate: a.acquisitionDate.toISOString().slice(0, 10),
      costMinor: Number(a.costMinor),
      accumulatedDepMinor: Number(a.accumulatedDepMinor),
      usefulLifeMonths: a.usefulLifeMonths,
      linkedVoucherId: a.linkedVoucherId,
    }));
  }

  async createFixedAsset(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateFixedAssetInput,
  ): Promise<FixedAssetSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const acqDate = new Date(`${input.acquisitionDate}T00:00:00.000Z`);
    const linkedVoucherId = await this.tryPostAccountingVoucher({
      entityId,
      userId,
      operation: 'FIXED_ASSET_ACQUISITION',
      amountMinor: input.costMinor,
      narration: `Fixed Asset Acquisition: ${input.assetCode} ${input.name}`,
      entryDate: acqDate,
      voucherType: 'JOURNAL',
    });

    const created = await this.prisma.fixedAssetItem.create({
      data: {
        entityId,
        assetCode: input.assetCode,
        name: input.name,
        acquisitionDate: acqDate,
        costMinor: BigInt(input.costMinor),
        usefulLifeMonths: input.usefulLifeMonths,
        linkedVoucherId,
        createdById: userId,
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      assetCode: created.assetCode,
      name: created.name,
      acquisitionDate: created.acquisitionDate.toISOString().slice(0, 10),
      costMinor: Number(created.costMinor),
      accumulatedDepMinor: Number(created.accumulatedDepMinor),
      usefulLifeMonths: created.usefulLifeMonths,
      linkedVoucherId: created.linkedVoucherId,
    };
  }

  async listPayrollRuns(
    organisationId: string,
    entityId: string,
  ): Promise<PayrollRunSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.payrollRun.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((p) => ({
      id: p.id,
      entityId: p.entityId,
      periodLabel: p.periodLabel,
      employeeCount: p.employeeCount,
      grossPayMinor: Number(p.grossPayMinor),
      deductionsMinor: Number(p.deductionsMinor),
      netPayMinor: Number(p.netPayMinor),
      linkedVoucherId: p.linkedVoucherId,
    }));
  }

  async createPayrollRun(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreatePayrollRunInput,
  ): Promise<PayrollRunSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const netPayMinor = Math.max(0, input.grossPayMinor - input.deductionsMinor);
    const linkedVoucherId = await this.tryPostAccountingVoucher({
      entityId,
      userId,
      operation: 'PAYROLL',
      amountMinor: input.grossPayMinor,
      narration: `Payroll Run: ${input.periodLabel}`,
      entryDate: new Date(),
      voucherType: 'JOURNAL',
    });

    const created = await this.prisma.payrollRun.create({
      data: {
        entityId,
        periodLabel: input.periodLabel,
        employeeCount: input.employeeCount,
        grossPayMinor: BigInt(input.grossPayMinor),
        deductionsMinor: BigInt(input.deductionsMinor),
        netPayMinor: BigInt(netPayMinor),
        linkedVoucherId,
        createdById: userId,
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      periodLabel: created.periodLabel,
      employeeCount: created.employeeCount,
      grossPayMinor: Number(created.grossPayMinor),
      deductionsMinor: Number(created.deductionsMinor),
      netPayMinor: Number(created.netPayMinor),
      linkedVoucherId: created.linkedVoucherId,
    };
  }

  async listCentres(
    organisationId: string,
    entityId: string,
  ): Promise<ResponsibilityCentreSummary[]> {
    await this.assertEntityAccess(organisationId, entityId);
    const rows = await this.prisma.responsibilityCentre.findMany({
      where: { entityId },
      orderBy: { code: 'asc' },
    });
    return rows.map((c) => ({
      id: c.id,
      entityId: c.entityId,
      centreType: c.centreType as 'COST_CENTRE' | 'PROFIT_CENTRE',
      code: c.code,
      name: c.name,
      budgetMinor: Number(c.budgetMinor),
      actualMinor: Number(c.actualMinor),
    }));
  }

  async createCentre(
    organisationId: string,
    entityId: string,
    input: CreateResponsibilityCentreInput,
  ): Promise<ResponsibilityCentreSummary> {
    await this.assertEntityAccess(organisationId, entityId);
    const created = await this.prisma.responsibilityCentre.create({
      data: {
        entityId,
        centreType: input.centreType,
        code: input.code,
        name: input.name,
        budgetMinor: BigInt(input.budgetMinor),
        actualMinor: BigInt(input.actualMinor),
      },
    });
    return {
      id: created.id,
      entityId: created.entityId,
      centreType: created.centreType as 'COST_CENTRE' | 'PROFIT_CENTRE',
      code: created.code,
      name: created.name,
      budgetMinor: Number(created.budgetMinor),
      actualMinor: Number(created.actualMinor),
    };
  }
}
