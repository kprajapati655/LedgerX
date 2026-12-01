import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  buildAdjustmentVoucherLines,
  computeProRataRecognition,
  computeStraightLinePeriodAmount,
  computeWrittenDownValuePeriodAmount,
  validateJournalEntry,
} from '@ledgerx/accounting-core';
import type {
  AdjustmentScheduleSummary,
  AdjustmentTypeCode,
  DepreciationMethodCode,
} from '@ledgerx/shared';
import type {
  CreateAdjustmentScheduleInput,
  RunAdjustmentInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

function mapSchedule(row: {
  id: string;
  entityId: string;
  name: string;
  adjustmentType: string;
  method: string | null;
  standardReference: string | null;
  debitAccountId: string;
  creditAccountId: string;
  totalAmountMinor: bigint;
  residualValueMinor: bigint;
  usefulLifePeriods: number;
  annualRateBps: number | null;
  recognizedMinor: bigint;
  isActive: boolean;
  debitAccount: { code: string; name: string };
  creditAccount: { code: string; name: string };
  runs: Array<{
    id: string;
    scheduleId: string;
    accountingPeriodId: string;
    voucherId: string;
    amountMinor: bigint;
    runDate: Date;
    accountingPeriod: { label: string };
    voucher: { voucherNumber: string };
  }>;
}): AdjustmentScheduleSummary {
  return {
    id: row.id,
    entityId: row.entityId,
    name: row.name,
    adjustmentType: row.adjustmentType as AdjustmentTypeCode,
    method: (row.method as DepreciationMethodCode | null) ?? null,
    standardReference: row.standardReference,
    debitAccountId: row.debitAccountId,
    debitAccountCode: row.debitAccount.code,
    debitAccountName: row.debitAccount.name,
    creditAccountId: row.creditAccountId,
    creditAccountCode: row.creditAccount.code,
    creditAccountName: row.creditAccount.name,
    totalAmountMinor: Number(row.totalAmountMinor),
    residualValueMinor: Number(row.residualValueMinor),
    usefulLifePeriods: row.usefulLifePeriods,
    annualRateBps: row.annualRateBps,
    recognizedMinor: Number(row.recognizedMinor),
    periodsRun: row.runs.length,
    isActive: row.isActive,
    runs: row.runs.map((run) => ({
      id: run.id,
      scheduleId: run.scheduleId,
      accountingPeriodId: run.accountingPeriodId,
      periodLabel: run.accountingPeriod.label,
      voucherId: run.voucherId,
      voucherNumber: run.voucher.voucherNumber,
      amountMinor: Number(run.amountMinor),
      runDate: run.runDate.toISOString().slice(0, 10),
    })),
  };
}

@Injectable()
export class AdjustmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSchedules(
    organisationId: string,
    entityId: string,
  ): Promise<AdjustmentScheduleSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.adjustmentSchedule.findMany({
      where: { entityId },
      include: {
        debitAccount: { select: { code: true, name: true } },
        creditAccount: { select: { code: true, name: true } },
        runs: {
          include: {
            accountingPeriod: { select: { label: true } },
            voucher: { select: { voucherNumber: true } },
          },
          orderBy: { runDate: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map(mapSchedule);
  }

  async createSchedule(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAdjustmentScheduleInput,
  ): Promise<AdjustmentScheduleSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    if (input.debitAccountId === input.creditAccountId) {
      throw new BadRequestException('Debit and credit accounts must be distinct');
    }

    if (input.residualValueMinor >= input.totalAmountMinor) {
      throw new BadRequestException(
        'Residual value must be less than total amount',
      );
    }

    if (
      input.method === 'WRITTEN_DOWN_VALUE' &&
      (!input.annualRateBps || input.annualRateBps <= 0)
    ) {
      throw new BadRequestException(
        'Annual rate (bps) is required for Written-Down Value depreciation',
      );
    }

    const accounts = await this.prisma.account.findMany({
      where: {
        id: { in: [input.debitAccountId, input.creditAccountId] },
        entityId,
      },
    });
    if (accounts.length !== 2) {
      throw new BadRequestException(
        'Both debit and credit accounts must belong to the entity',
      );
    }
    const invalid = accounts.find((a) => !a.isActive || a.isGroup);
    if (invalid) {
      throw new BadRequestException(
        `Account ${invalid.code} must be active and non-group`,
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const schedule = await tx.adjustmentSchedule.create({
        data: {
          entityId,
          name: input.name,
          adjustmentType: input.adjustmentType,
          method: input.method ?? null,
          standardReference: input.standardReference ?? null,
          debitAccountId: input.debitAccountId,
          creditAccountId: input.creditAccountId,
          totalAmountMinor: BigInt(input.totalAmountMinor),
          residualValueMinor: BigInt(input.residualValueMinor),
          usefulLifePeriods: input.usefulLifePeriods,
          annualRateBps: input.annualRateBps ?? null,
          createdById: userId,
        },
        include: {
          debitAccount: { select: { code: true, name: true } },
          creditAccount: { select: { code: true, name: true } },
          runs: {
            include: {
              accountingPeriod: { select: { label: true } },
              voucher: { select: { voucherNumber: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ADJUSTMENT_SCHEDULE_CREATED',
          resourceType: 'AdjustmentSchedule',
          resourceId: schedule.id,
          metadata: {
            entityId,
            adjustmentType: schedule.adjustmentType,
            totalAmountMinor: schedule.totalAmountMinor.toString(),
          },
        },
      });

      return schedule;
    });

    return mapSchedule(created);
  }

  async runAdjustmentForPeriod(
    organisationId: string,
    entityId: string,
    scheduleId: string,
    userId: string,
    input: RunAdjustmentInput,
  ): Promise<AdjustmentScheduleSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const schedule = await this.prisma.adjustmentSchedule.findFirst({
      where: { id: scheduleId, entityId },
      include: {
        runs: true,
      },
    });
    if (!schedule) {
      throw new NotFoundException('Adjustment schedule not found');
    }
    if (!schedule.isActive) {
      throw new BadRequestException('Adjustment schedule is inactive');
    }

    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        id: input.accountingPeriodId,
        financialYear: { entityId },
      },
    });
    if (!period) {
      throw new NotFoundException('Accounting period not found for entity');
    }
    if (period.status !== 'OPEN') {
      throw new BadRequestException(
        `Cannot post adjustment into ${period.status} period "${period.label}"`,
      );
    }

    const alreadyRun = schedule.runs.some(
      (r) => r.accountingPeriodId === period.id,
    );
    if (alreadyRun) {
      throw new ConflictException(
        `Adjustment "${schedule.name}" has already been executed for period "${period.label}"`,
      );
    }

    const periodIndex = schedule.runs.length + 1;
    const totalAmountMinor = Number(schedule.totalAmountMinor);
    const residualValueMinor = Number(schedule.residualValueMinor);
    const recognizedMinor = Number(schedule.recognizedMinor);

    let amountMinor: number;
    if (input.overrideAmountMinor !== undefined) {
      amountMinor = input.overrideAmountMinor;
    } else if (
      schedule.adjustmentType === 'DEPRECIATION' &&
      schedule.method === 'WRITTEN_DOWN_VALUE' &&
      schedule.annualRateBps
    ) {
      amountMinor = computeWrittenDownValuePeriodAmount({
        costMinor: totalAmountMinor,
        residualValueMinor,
        annualRateBps: schedule.annualRateBps,
        accumulatedMinor: recognizedMinor,
      });
    } else if (
      schedule.adjustmentType === 'DEPRECIATION' ||
      schedule.adjustmentType === 'AMORTISATION'
    ) {
      amountMinor = computeStraightLinePeriodAmount({
        costMinor: totalAmountMinor,
        residualValueMinor,
        usefulLifePeriods: schedule.usefulLifePeriods,
        accumulatedMinor: recognizedMinor,
        periodIndex,
      });
    } else {
      amountMinor = computeProRataRecognition({
        totalAmountMinor,
        totalPeriods: schedule.usefulLifePeriods,
        recognizedMinor,
        periodIndex,
      });
    }

    if (amountMinor <= 0) {
      throw new BadRequestException(
        'No remaining balance to adjust for this schedule',
      );
    }

    const narration = `${schedule.adjustmentType} — ${schedule.name} (${period.label})`;
    const lines = buildAdjustmentVoucherLines({
      debitAccountId: schedule.debitAccountId,
      creditAccountId: schedule.creditAccountId,
      amountMinor,
      narration,
    });

    validateJournalEntry({
      voucherType: 'ADJUSTMENT',
      entryDate: input.entryDate,
      narration,
      lines,
    });

    const adjCount = await this.prisma.voucher.count({
      where: { entityId, voucherType: 'ADJUSTMENT' },
    });
    const voucherNumber = `ADJ-${String(adjCount + 1).padStart(5, '0')}`;
    const entryDate = new Date(`${input.entryDate}T00:00:00.000Z`);

    await this.prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.create({
        data: {
          entityId,
          financialYearId: period.financialYearId,
          accountingPeriodId: period.id,
          voucherNumber,
          voucherType: 'ADJUSTMENT',
          entryDate,
          narration,
          status: 'POSTED',
          totalDebitMinor: BigInt(amountMinor),
          totalCreditMinor: BigInt(amountMinor),
          postedAt: new Date(),
          postedById: userId,
          createdById: userId,
          lines: {
            create: lines.map((line, idx) => ({
              lineNumber: idx + 1,
              accountId: line.accountId,
              debitMinor: BigInt(line.debitMinor),
              creditMinor: BigInt(line.creditMinor),
              narration: line.narration ?? null,
            })),
          },
        },
        include: { lines: true },
      });

      await tx.ledgerEntry.createMany({
        data: voucher.lines.map((line) => ({
          entityId,
          accountingPeriodId: period.id,
          accountId: line.accountId,
          voucherId: voucher.id,
          voucherLineId: line.id,
          entryDate,
          debitMinor: line.debitMinor,
          creditMinor: line.creditMinor,
        })),
      });

      await tx.adjustmentRun.create({
        data: {
          scheduleId: schedule.id,
          accountingPeriodId: period.id,
          voucherId: voucher.id,
          amountMinor: BigInt(amountMinor),
          runDate: entryDate,
          createdById: userId,
        },
      });

      await tx.adjustmentSchedule.update({
        where: { id: schedule.id },
        data: {
          recognizedMinor: BigInt(recognizedMinor + amountMinor),
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ADJUSTMENT_RUN_POSTED',
          resourceType: 'AdjustmentSchedule',
          resourceId: schedule.id,
          metadata: {
            voucherId: voucher.id,
            voucherNumber,
            accountingPeriodId: period.id,
            amountMinor,
          },
        },
      });
    });

    const refreshed = await this.prisma.adjustmentSchedule.findUniqueOrThrow({
      where: { id: schedule.id },
      include: {
        debitAccount: { select: { code: true, name: true } },
        creditAccount: { select: { code: true, name: true } },
        runs: {
          include: {
            accountingPeriod: { select: { label: true } },
            voucher: { select: { voucherNumber: true } },
          },
          orderBy: { runDate: 'desc' },
        },
      },
    });

    return mapSchedule(refreshed);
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
