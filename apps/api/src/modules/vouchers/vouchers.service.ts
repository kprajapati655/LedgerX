import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  JournalValidationError,
  buildReversalLines,
  validateJournalEntry,
} from '@ledgerx/accounting-core';
import type {
  VoucherStatusCode,
  VoucherSummary,
  VoucherTypeCode,
} from '@ledgerx/shared';
import type {
  CreateVoucherInput,
  ReverseVoucherInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

function mapVoucher(row: {
  id: string;
  entityId: string;
  financialYearId: string;
  accountingPeriodId: string;
  branchId: string | null;
  voucherNumber: string;
  voucherType: string;
  entryDate: Date;
  narration: string;
  status: string;
  totalDebitMinor: bigint;
  totalCreditMinor: bigint;
  postedAt: Date | null;
  reversedByVoucherId: string | null;
  lines: Array<{
    id: string;
    lineNumber: number;
    accountId: string;
    debitMinor: bigint;
    creditMinor: bigint;
    narration: string | null;
    account: { code: string; name: string };
  }>;
}): VoucherSummary {
  return {
    id: row.id,
    entityId: row.entityId,
    financialYearId: row.financialYearId,
    accountingPeriodId: row.accountingPeriodId,
    branchId: row.branchId,
    voucherNumber: row.voucherNumber,
    voucherType: row.voucherType as VoucherTypeCode,
    entryDate: row.entryDate.toISOString().slice(0, 10),
    narration: row.narration,
    status: row.status as VoucherStatusCode,
    totalDebitMinor: Number(row.totalDebitMinor),
    totalCreditMinor: Number(row.totalCreditMinor),
    postedAt: row.postedAt ? row.postedAt.toISOString() : null,
    reversedByVoucherId: row.reversedByVoucherId,
    lines: row.lines.map((line) => ({
      id: line.id,
      lineNumber: line.lineNumber,
      accountId: line.accountId,
      accountCode: line.account.code,
      accountName: line.account.name,
      debitMinor: Number(line.debitMinor),
      creditMinor: Number(line.creditMinor),
      narration: line.narration,
    })),
  };
}

@Injectable()
export class VouchersService {
  constructor(private readonly prisma: PrismaService) {}

  async listVouchers(
    organisationId: string,
    entityId: string,
  ): Promise<VoucherSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.voucher.findMany({
      where: { entityId },
      include: {
        lines: {
          include: { account: { select: { code: true, name: true } } },
          orderBy: { lineNumber: 'asc' },
        },
      },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
    });

    return rows.map(mapVoucher);
  }

  async createDraftVoucher(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateVoucherInput,
  ): Promise<VoucherSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    let balanceSummary;
    try {
      balanceSummary = validateJournalEntry({
        voucherType: input.voucherType,
        entryDate: input.entryDate,
        narration: input.narration,
        lines: input.lines,
      });
    } catch (error) {
      if (error instanceof JournalValidationError) {
        throw new BadRequestException(error.issues.join('; '));
      }
      throw error;
    }

    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        id: input.accountingPeriodId,
        financialYear: { entityId },
      },
      include: { financialYear: true },
    });
    if (!period) {
      throw new NotFoundException('Accounting period not found for entity');
    }
    if (period.status !== 'OPEN') {
      throw new BadRequestException(
        `Accounting period "${period.label}" is ${period.status}; cannot create voucher`,
      );
    }

    const accountIds = Array.from(new Set(input.lines.map((l) => l.accountId)));
    const accounts = await this.prisma.account.findMany({
      where: { id: { in: accountIds }, entityId },
    });
    if (accounts.length !== accountIds.length) {
      throw new BadRequestException('One or more accounts do not belong to entity');
    }
    const invalidAccount = accounts.find((a) => !a.isActive || a.isGroup);
    if (invalidAccount) {
      throw new BadRequestException(
        `Account ${invalidAccount.code} (${invalidAccount.name}) is inactive or a group account`,
      );
    }

    const voucherNumber = await this.generateVoucherNumber(
      entityId,
      input.voucherType,
    );

    const created = await this.prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.create({
        data: {
          entityId,
          financialYearId: period.financialYearId,
          accountingPeriodId: period.id,
          branchId: input.branchId ?? null,
          voucherNumber,
          voucherType: input.voucherType,
          entryDate: new Date(`${input.entryDate}T00:00:00.000Z`),
          narration: input.narration,
          status: 'DRAFT',
          totalDebitMinor: BigInt(balanceSummary.totalDebitMinor),
          totalCreditMinor: BigInt(balanceSummary.totalCreditMinor),
          createdById: userId,
          lines: {
            create: input.lines.map((line, idx) => ({
              lineNumber: idx + 1,
              accountId: line.accountId,
              debitMinor: BigInt(line.debitMinor),
              creditMinor: BigInt(line.creditMinor),
              narration: line.narration ?? null,
            })),
          },
        },
        include: {
          lines: {
            include: { account: { select: { code: true, name: true } } },
            orderBy: { lineNumber: 'asc' },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'VOUCHER_DRAFT_CREATED',
          resourceType: 'Voucher',
          resourceId: voucher.id,
          metadata: {
            voucherNumber: voucher.voucherNumber,
            voucherType: voucher.voucherType,
          },
        },
      });

      return voucher;
    });

    return mapVoucher(created);
  }

  async postVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
    userId: string,
  ): Promise<VoucherSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const voucher = await this.prisma.voucher.findFirst({
      where: { id: voucherId, entityId },
      include: {
        accountingPeriod: true,
        lines: {
          include: { account: { select: { code: true, name: true } } },
          orderBy: { lineNumber: 'asc' },
        },
      },
    });

    if (!voucher) {
      throw new NotFoundException('Voucher not found');
    }
    if (voucher.status !== 'DRAFT') {
      throw new ConflictException(`Voucher is already ${voucher.status}`);
    }
    if (voucher.accountingPeriod.status !== 'OPEN') {
      throw new BadRequestException(
        `Cannot post into ${voucher.accountingPeriod.status} period "${voucher.accountingPeriod.label}"`,
      );
    }

    try {
      validateJournalEntry({
        voucherType: voucher.voucherType,
        entryDate: voucher.entryDate.toISOString().slice(0, 10),
        narration: voucher.narration,
        lines: voucher.lines.map((line) => ({
          accountId: line.accountId,
          debitMinor: Number(line.debitMinor),
          creditMinor: Number(line.creditMinor),
          narration: line.narration ?? undefined,
        })),
      });
    } catch (error) {
      if (error instanceof JournalValidationError) {
        throw new BadRequestException(error.issues.join('; '));
      }
      throw error;
    }

    const posted = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.voucher.update({
        where: { id: voucher.id },
        data: {
          status: 'POSTED',
          postedAt: new Date(),
          postedById: userId,
        },
        include: {
          lines: {
            include: { account: { select: { code: true, name: true } } },
            orderBy: { lineNumber: 'asc' },
          },
        },
      });

      await tx.ledgerEntry.createMany({
        data: voucher.lines.map((line) => ({
          entityId,
          accountingPeriodId: voucher.accountingPeriodId,
          accountId: line.accountId,
          voucherId: voucher.id,
          voucherLineId: line.id,
          entryDate: voucher.entryDate,
          debitMinor: line.debitMinor,
          creditMinor: line.creditMinor,
        })),
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'VOUCHER_POSTED',
          resourceType: 'Voucher',
          resourceId: voucher.id,
          metadata: {
            voucherNumber: voucher.voucherNumber,
            totalDebitMinor: voucher.totalDebitMinor.toString(),
          },
        },
      });

      return updated;
    });

    return mapVoucher(posted);
  }

  async reverseVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
    userId: string,
    input: ReverseVoucherInput,
  ): Promise<VoucherSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const original = await this.prisma.voucher.findFirst({
      where: { id: voucherId, entityId },
      include: {
        lines: { orderBy: { lineNumber: 'asc' } },
      },
    });

    if (!original) {
      throw new NotFoundException('Voucher not found');
    }
    if (original.status !== 'POSTED') {
      throw new BadRequestException('Only POSTED vouchers can be reversed');
    }
    if (original.reversedByVoucherId) {
      throw new ConflictException('Voucher has already been reversed');
    }

    const targetPeriod = await this.prisma.accountingPeriod.findFirst({
      where: {
        id: input.accountingPeriodId,
        financialYear: { entityId },
      },
    });
    if (!targetPeriod) {
      throw new NotFoundException('Target accounting period not found');
    }
    if (targetPeriod.status !== 'OPEN') {
      throw new BadRequestException(
        `Target period "${targetPeriod.label}" is ${targetPeriod.status}`,
      );
    }

    const reversedLines = buildReversalLines(
      original.lines.map((l) => ({
        accountId: l.accountId,
        debitMinor: Number(l.debitMinor),
        creditMinor: Number(l.creditMinor),
        narration: l.narration ?? undefined,
      })),
    );

    const reversalNumber = await this.generateVoucherNumber(entityId, 'REVERSAL');
    const reversalNarration =
      input.narration ?? `Reversal of ${original.voucherNumber}: ${original.narration}`;

    const reversalVoucher = await this.prisma.$transaction(async (tx) => {
      const created = await tx.voucher.create({
        data: {
          entityId,
          financialYearId: targetPeriod.financialYearId,
          accountingPeriodId: targetPeriod.id,
          branchId: original.branchId,
          voucherNumber: reversalNumber,
          voucherType: 'REVERSAL',
          entryDate: new Date(`${input.entryDate}T00:00:00.000Z`),
          narration: reversalNarration,
          status: 'POSTED',
          totalDebitMinor: original.totalCreditMinor,
          totalCreditMinor: original.totalDebitMinor,
          postedAt: new Date(),
          postedById: userId,
          createdById: userId,
          lines: {
            create: reversedLines.map((line, idx) => ({
              lineNumber: idx + 1,
              accountId: line.accountId,
              debitMinor: BigInt(line.debitMinor),
              creditMinor: BigInt(line.creditMinor),
              narration: line.narration ?? null,
            })),
          },
        },
        include: {
          lines: {
            include: { account: { select: { code: true, name: true } } },
            orderBy: { lineNumber: 'asc' },
          },
        },
      });

      await tx.ledgerEntry.createMany({
        data: created.lines.map((line) => ({
          entityId,
          accountingPeriodId: targetPeriod.id,
          accountId: line.accountId,
          voucherId: created.id,
          voucherLineId: line.id,
          entryDate: created.entryDate,
          debitMinor: line.debitMinor,
          creditMinor: line.creditMinor,
        })),
      });

      await tx.voucher.update({
        where: { id: original.id },
        data: {
          status: 'REVERSED',
          reversedByVoucherId: created.id,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'VOUCHER_REVERSED',
          resourceType: 'Voucher',
          resourceId: original.id,
          metadata: {
            originalVoucherNumber: original.voucherNumber,
            reversalVoucherId: created.id,
            reversalVoucherNumber: created.voucherNumber,
          },
        },
      });

      return created;
    });

    return mapVoucher(reversalVoucher);
  }

  private async generateVoucherNumber(
    entityId: string,
    voucherType: string,
  ): Promise<string> {
    const count = await this.prisma.voucher.count({
      where: { entityId, voucherType: voucherType as never },
    });
    const prefix = voucherType.slice(0, 3).toUpperCase();
    return `${prefix}-${String(count + 1).padStart(5, '0')}`;
  }

  private async assertEntityInOrg(
    organisationId: string,
    entityId: string,
  ): Promise<void> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }
  }
}
