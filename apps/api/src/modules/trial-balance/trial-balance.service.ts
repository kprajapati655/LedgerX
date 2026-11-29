import { Injectable, NotFoundException } from '@nestjs/common';
import {
  computeTrialBalance,
  type AccountType,
  type NormalBalance,
} from '@ledgerx/accounting-core';
import type { TrialBalanceReportResponse } from '@ledgerx/shared';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class TrialBalanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getTrialBalance(
    organisationId: string,
    entityId: string,
    asOfDate?: string,
  ): Promise<TrialBalanceReportResponse> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }

    const accounts = await this.prisma.account.findMany({
      where: { entityId, isGroup: false },
      orderBy: { code: 'asc' },
    });

    const grouped = await this.prisma.ledgerEntry.groupBy({
      by: ['accountId'],
      where: {
        entityId,
        ...(asOfDate
          ? { entryDate: { lte: new Date(`${asOfDate}T23:59:59.999Z`) } }
          : {}),
      },
      _sum: {
        debitMinor: true,
        creditMinor: true,
      },
    });

    const sumsByAccount = new Map(
      grouped.map((row) => [
        row.accountId,
        {
          debitMinor: Number(row._sum.debitMinor ?? 0n),
          creditMinor: Number(row._sum.creditMinor ?? 0n),
        },
      ]),
    );

    return computeTrialBalance(
      accounts.map((acc) => {
        const movement = sumsByAccount.get(acc.id);
        return {
          accountId: acc.id,
          code: acc.code,
          name: acc.name,
          type: acc.type as AccountType,
          normalBalance: acc.normalBalance as NormalBalance,
          openingBalanceMinor: Number(acc.openingBalanceMinor),
          openingBalanceSide: acc.openingBalanceSide as NormalBalance,
          periodDebitMinor: movement?.debitMinor ?? 0,
          periodCreditMinor: movement?.creditMinor ?? 0,
        };
      }),
    );
  }
}
