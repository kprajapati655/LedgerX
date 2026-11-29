import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NORMAL_BALANCE_BY_ACCOUNT_TYPE,
  type AccountType,
} from '@ledgerx/accounting-core';
import type {
  AccountClassificationCode,
  AccountSummary,
  AccountTypeCode,
  NormalBalanceCode,
} from '@ledgerx/shared';
import type { CreateAccountInput } from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

const STARTER_ACCOUNTS: readonly {
  code: string;
  name: string;
  type: AccountTypeCode;
  classification: AccountClassificationCode | null;
  isGroup: boolean;
  parentCode?: string;
}[] = [
  { code: '1000', name: 'Assets', type: 'ASSET', classification: null, isGroup: true },
  { code: '1100', name: 'Cash and Bank', type: 'ASSET', classification: 'CURRENT', isGroup: false, parentCode: '1000' },
  { code: '1200', name: 'Trade Receivables', type: 'ASSET', classification: 'CURRENT', isGroup: false, parentCode: '1000' },
  { code: '2000', name: 'Liabilities', type: 'LIABILITY', classification: null, isGroup: true },
  { code: '2100', name: 'Trade Payables', type: 'LIABILITY', classification: 'CURRENT', isGroup: false, parentCode: '2000' },
  { code: '2200', name: 'Tax Payable', type: 'LIABILITY', classification: 'CURRENT', isGroup: false, parentCode: '2000' },
  { code: '3000', name: 'Equity', type: 'EQUITY', classification: null, isGroup: true },
  { code: '3100', name: 'Share Capital', type: 'EQUITY', classification: null, isGroup: false, parentCode: '3000' },
  { code: '4000', name: 'Income', type: 'INCOME', classification: null, isGroup: true },
  { code: '4100', name: 'Operating Revenue', type: 'INCOME', classification: null, isGroup: false, parentCode: '4000' },
  { code: '5000', name: 'Expenses', type: 'EXPENSE', classification: null, isGroup: true },
  { code: '5100', name: 'Operating Expenses', type: 'EXPENSE', classification: null, isGroup: false, parentCode: '5000' },
];

function mapAccount(row: {
  id: string;
  entityId: string;
  parentId: string | null;
  code: string;
  name: string;
  type: string;
  normalBalance: string;
  classification: string | null;
  isGroup: boolean;
  isSystem: boolean;
  isActive: boolean;
  openingBalanceMinor: bigint;
  openingBalanceSide: string;
}): AccountSummary {
  return {
    id: row.id,
    entityId: row.entityId,
    parentId: row.parentId,
    code: row.code,
    name: row.name,
    type: row.type as AccountTypeCode,
    normalBalance: row.normalBalance as NormalBalanceCode,
    classification: (row.classification as AccountClassificationCode | null) ?? null,
    isGroup: row.isGroup,
    isSystem: row.isSystem,
    isActive: row.isActive,
    openingBalanceMinor: Number(row.openingBalanceMinor),
    openingBalanceSide: row.openingBalanceSide as NormalBalanceCode,
  };
}

@Injectable()
export class ChartOfAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAccounts(
    organisationId: string,
    entityId: string,
  ): Promise<AccountSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.account.findMany({
      where: { entityId },
      orderBy: [{ code: 'asc' }],
    });

    return rows.map(mapAccount);
  }

  async createAccount(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateAccountInput,
  ): Promise<AccountSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const existing = await this.prisma.account.findUnique({
      where: { entityId_code: { entityId, code: input.code } },
    });
    if (existing) {
      throw new ConflictException(`Account code ${input.code} already exists`);
    }

    if (input.parentId) {
      const parent = await this.prisma.account.findFirst({
        where: { id: input.parentId, entityId },
      });
      if (!parent) {
        throw new NotFoundException('Parent account not found in entity');
      }
      if (!parent.isGroup) {
        throw new BadRequestException('Parent account must be a group account');
      }
      if (parent.type !== input.type) {
        throw new BadRequestException(
          `Child account type (${input.type}) must match parent type (${parent.type})`,
        );
      }
    }

    if (input.isGroup && input.openingBalanceMinor > 0) {
      throw new BadRequestException(
        'Group accounts cannot carry an opening balance',
      );
    }

    const normalBalance = NORMAL_BALANCE_BY_ACCOUNT_TYPE[input.type as AccountType];
    const openingBalanceSide = input.openingBalanceSide ?? normalBalance;

    const created = await this.prisma.$transaction(async (tx) => {
      const account = await tx.account.create({
        data: {
          entityId,
          parentId: input.parentId ?? null,
          code: input.code,
          name: input.name,
          type: input.type,
          normalBalance,
          classification: input.classification ?? null,
          isGroup: input.isGroup,
          openingBalanceMinor: BigInt(input.openingBalanceMinor),
          openingBalanceSide,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'ACCOUNT_CREATED',
          resourceType: 'Account',
          resourceId: account.id,
          metadata: {
            entityId,
            code: account.code,
            type: account.type,
            isGroup: account.isGroup,
          },
        },
      });

      return account;
    });

    return mapAccount(created);
  }

  async seedStarterAccounts(
    organisationId: string,
    entityId: string,
    userId: string,
  ): Promise<AccountSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const existingCount = await this.prisma.account.count({
      where: { entityId },
    });
    if (existingCount > 0) {
      throw new ConflictException(
        'Entity already has accounts; starter Chart of Accounts only seeds empty entities',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const codeToId = new Map<string, string>();

      for (const item of STARTER_ACCOUNTS) {
        const normalBalance = NORMAL_BALANCE_BY_ACCOUNT_TYPE[item.type];
        const created = await tx.account.create({
          data: {
            entityId,
            parentId: item.parentCode ? (codeToId.get(item.parentCode) ?? null) : null,
            code: item.code,
            name: item.name,
            type: item.type,
            normalBalance,
            classification: item.classification,
            isGroup: item.isGroup,
            isSystem: true,
            openingBalanceMinor: 0n,
            openingBalanceSide: normalBalance,
          },
        });
        codeToId.set(item.code, created.id);
      }

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'COA_STARTER_SEEDED',
          resourceType: 'Entity',
          resourceId: entityId,
          metadata: { accountCount: STARTER_ACCOUNTS.length },
        },
      });
    });

    return this.listAccounts(organisationId, entityId);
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
