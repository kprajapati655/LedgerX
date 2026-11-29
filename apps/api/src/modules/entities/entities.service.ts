import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AccountingFrameworkCode,
  AccountingPeriodStatusCode,
  AccountingPeriodSummary,
  BranchSummary,
  EntitySummary,
  FinancialYearStatusCode,
  FinancialYearSummary,
} from '@ledgerx/shared';
import type {
  CreateBranchInput,
  CreateEntityInput,
  CreateFinancialYearInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

interface GeneratedPeriod {
  periodNumber: number;
  label: string;
  startDate: Date;
  endDate: Date;
}

export function generateMonthlyPeriods(
  startDateIso: string,
  endDateIso: string,
): GeneratedPeriod[] {
  const start = new Date(`${startDateIso}T00:00:00.000Z`);
  const end = new Date(`${endDateIso}T00:00:00.000Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new BadRequestException('Financial year endDate must be after startDate');
  }

  const periods: GeneratedPeriod[] = [];
  let cursor = new Date(start.getTime());
  let periodNumber = 1;

  while (cursor <= end && periodNumber <= 24) {
    const monthStart = new Date(cursor.getTime());
    const nextMonthStart = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
    );
    const naturalMonthEnd = new Date(nextMonthStart.getTime() - 86_400_000);
    const periodEnd = naturalMonthEnd < end ? naturalMonthEnd : new Date(end.getTime());

    const label = monthStart.toLocaleString('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });

    periods.push({
      periodNumber,
      label,
      startDate: monthStart,
      endDate: periodEnd,
    });

    if (periodEnd >= end) {
      break;
    }

    cursor = nextMonthStart;
    periodNumber += 1;
  }

  return periods;
}

@Injectable()
export class EntitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async listEntities(organisationId: string): Promise<EntitySummary[]> {
    const rows = await this.prisma.entity.findMany({
      where: { organisationId },
      include: { branches: { orderBy: { code: 'asc' } } },
      orderBy: { code: 'asc' },
    });

    return rows.map((row) => ({
      id: row.id,
      organisationId: row.organisationId,
      code: row.code,
      name: row.name,
      legalName: row.legalName,
      accountingFramework: row.accountingFramework as AccountingFrameworkCode,
      legalJurisdiction: row.legalJurisdiction,
      baseCurrency: row.baseCurrency,
      isActive: row.isActive,
      branches: row.branches.map((b) => ({
        id: b.id,
        entityId: b.entityId,
        code: b.code,
        name: b.name,
        isHeadOffice: b.isHeadOffice,
      })),
    }));
  }

  async createEntity(
    organisationId: string,
    userId: string,
    input: CreateEntityInput,
  ): Promise<EntitySummary> {
    const existing = await this.prisma.entity.findUnique({
      where: {
        organisationId_code: { organisationId, code: input.code },
      },
    });
    if (existing) {
      throw new ConflictException(`Entity code ${input.code} already exists`);
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const entity = await tx.entity.create({
        data: {
          organisationId,
          code: input.code,
          name: input.name,
          legalName: input.legalName,
          accountingFramework: input.accountingFramework,
          legalJurisdiction: input.legalJurisdiction,
          baseCurrency: input.baseCurrency,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ENTITY_CREATED',
          resourceType: 'Entity',
          resourceId: entity.id,
          metadata: {
            code: entity.code,
            accountingFramework: entity.accountingFramework,
            legalJurisdiction: entity.legalJurisdiction,
            baseCurrency: entity.baseCurrency,
          },
        },
      });

      return entity;
    });

    return {
      id: created.id,
      organisationId: created.organisationId,
      code: created.code,
      name: created.name,
      legalName: created.legalName,
      accountingFramework: created.accountingFramework as AccountingFrameworkCode,
      legalJurisdiction: created.legalJurisdiction,
      baseCurrency: created.baseCurrency,
      isActive: created.isActive,
      branches: [],
    };
  }

  async createBranch(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateBranchInput,
  ): Promise<BranchSummary> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }

    const existing = await this.prisma.branch.findUnique({
      where: {
        entityId_code: { entityId, code: input.code },
      },
    });
    if (existing) {
      throw new ConflictException(`Branch code ${input.code} already exists`);
    }

    const branch = await this.prisma.$transaction(async (tx) => {
      const created = await tx.branch.create({
        data: {
          entityId,
          code: input.code,
          name: input.name,
          isHeadOffice: input.isHeadOffice,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'BRANCH_CREATED',
          resourceType: 'Branch',
          resourceId: created.id,
          metadata: { entityId, code: created.code },
        },
      });

      return created;
    });

    return {
      id: branch.id,
      entityId: branch.entityId,
      code: branch.code,
      name: branch.name,
      isHeadOffice: branch.isHeadOffice,
    };
  }

  async listFinancialYears(
    organisationId: string,
    entityId: string,
  ): Promise<FinancialYearSummary[]> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }

    const years = await this.prisma.financialYear.findMany({
      where: { entityId },
      include: { periods: { orderBy: { periodNumber: 'asc' } } },
      orderBy: { startDate: 'desc' },
    });

    return years.map((fy) => ({
      id: fy.id,
      entityId: fy.entityId,
      label: fy.label,
      startDate: fy.startDate.toISOString().slice(0, 10),
      endDate: fy.endDate.toISOString().slice(0, 10),
      status: fy.status as FinancialYearStatusCode,
      periods: fy.periods.map((p) => ({
        id: p.id,
        financialYearId: p.financialYearId,
        periodNumber: p.periodNumber,
        label: p.label,
        startDate: p.startDate.toISOString().slice(0, 10),
        endDate: p.endDate.toISOString().slice(0, 10),
        status: p.status as AccountingPeriodStatusCode,
      })),
    }));
  }

  async createFinancialYear(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateFinancialYearInput,
  ): Promise<FinancialYearSummary> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }

    const existing = await this.prisma.financialYear.findUnique({
      where: { entityId_label: { entityId, label: input.label } },
    });
    if (existing) {
      throw new ConflictException(`Financial year ${input.label} already exists`);
    }

    const generatedPeriods = generateMonthlyPeriods(input.startDate, input.endDate);

    const created = await this.prisma.$transaction(async (tx) => {
      const fy = await tx.financialYear.create({
        data: {
          entityId,
          label: input.label,
          startDate: new Date(`${input.startDate}T00:00:00.000Z`),
          endDate: new Date(`${input.endDate}T00:00:00.000Z`),
          periods: {
            create: generatedPeriods,
          },
        },
        include: {
          periods: { orderBy: { periodNumber: 'asc' } },
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'FINANCIAL_YEAR_CREATED',
          resourceType: 'FinancialYear',
          resourceId: fy.id,
          metadata: { entityId, label: fy.label, periodCount: fy.periods.length },
        },
      });

      return fy;
    });

    return {
      id: created.id,
      entityId: created.entityId,
      label: created.label,
      startDate: created.startDate.toISOString().slice(0, 10),
      endDate: created.endDate.toISOString().slice(0, 10),
      status: created.status as FinancialYearStatusCode,
      periods: created.periods.map((p) => ({
        id: p.id,
        financialYearId: p.financialYearId,
        periodNumber: p.periodNumber,
        label: p.label,
        startDate: p.startDate.toISOString().slice(0, 10),
        endDate: p.endDate.toISOString().slice(0, 10),
        status: p.status as AccountingPeriodStatusCode,
      })),
    };
  }

  async togglePeriodLock(
    organisationId: string,
    periodId: string,
    userId: string,
    lock: boolean,
  ): Promise<AccountingPeriodSummary> {
    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        id: periodId,
        financialYear: {
          entity: { organisationId },
        },
      },
    });

    if (!period) {
      throw new NotFoundException('Accounting period not found in organisation');
    }

    if (period.status === 'CLOSED') {
      throw new BadRequestException('Closed accounting periods cannot be modified');
    }

    const nextStatus = lock ? 'LOCKED' : 'OPEN';
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.accountingPeriod.update({
        where: { id: period.id },
        data: { status: nextStatus },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: lock ? 'PERIOD_LOCKED' : 'PERIOD_UNLOCKED',
          resourceType: 'AccountingPeriod',
          resourceId: row.id,
          metadata: { label: row.label, status: nextStatus },
        },
      });

      return row;
    });

    return {
      id: updated.id,
      financialYearId: updated.financialYearId,
      periodNumber: updated.periodNumber,
      label: updated.label,
      startDate: updated.startDate.toISOString().slice(0, 10),
      endDate: updated.endDate.toISOString().slice(0, 10),
      status: updated.status as AccountingPeriodStatusCode,
    };
  }
}
