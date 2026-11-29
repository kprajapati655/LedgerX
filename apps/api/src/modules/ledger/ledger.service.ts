import { Injectable, NotFoundException } from '@nestjs/common';
import {
  computeLedgerMovements,
  type NormalBalance,
} from '@ledgerx/accounting-core';
import type {
  AccountClassificationCode,
  AccountTypeCode,
  LedgerReportResponse,
  NormalBalanceCode,
} from '@ledgerx/shared';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async getAccountLedger(
    organisationId: string,
    entityId: string,
    accountId: string,
    fromDate?: string,
    toDate?: string,
  ): Promise<LedgerReportResponse> {
    const account = await this.prisma.account.findFirst({
      where: { id: accountId, entityId, entity: { organisationId } },
    });
    if (!account) {
      throw new NotFoundException('Account not found in entity');
    }

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (fromDate) {
      dateFilter.gte = new Date(`${fromDate}T00:00:00.000Z`);
    }
    if (toDate) {
      dateFilter.lte = new Date(`${toDate}T23:59:59.999Z`);
    }

    const entries = await this.prisma.ledgerEntry.findMany({
      where: {
        entityId,
        accountId,
        ...(fromDate || toDate ? { entryDate: dateFilter } : {}),
      },
      include: {
        voucher: {
          select: {
            voucherNumber: true,
            voucherType: true,
            narration: true,
          },
        },
        voucherLine: {
          select: { narration: true },
        },
      },
      orderBy: [{ entryDate: 'asc' }, { createdAt: 'asc' }],
    });

    const computed = computeLedgerMovements({
      normalBalance: account.normalBalance as NormalBalance,
      openingBalanceMinor: Number(account.openingBalanceMinor),
      openingBalanceSide: account.openingBalanceSide as NormalBalance,
      entries: entries.map((entry) => ({
        entryId: entry.id,
        voucherId: entry.voucherId,
        voucherNumber: entry.voucher.voucherNumber,
        voucherType: entry.voucher.voucherType,
        entryDate: entry.entryDate.toISOString().slice(0, 10),
        narration: entry.voucherLine.narration ?? entry.voucher.narration,
        debitMinor: Number(entry.debitMinor),
        creditMinor: Number(entry.creditMinor),
      })),
    });

    return {
      account: {
        id: account.id,
        entityId: account.entityId,
        parentId: account.parentId,
        code: account.code,
        name: account.name,
        type: account.type as AccountTypeCode,
        normalBalance: account.normalBalance as NormalBalanceCode,
        classification:
          (account.classification as AccountClassificationCode | null) ?? null,
        isGroup: account.isGroup,
        isSystem: account.isSystem,
        isActive: account.isActive,
        openingBalanceMinor: Number(account.openingBalanceMinor),
        openingBalanceSide: account.openingBalanceSide as NormalBalanceCode,
      },
      ...computed,
    };
  }
}
