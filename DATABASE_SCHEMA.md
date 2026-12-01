# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2**, **Phase 3**, and **Phase 6**. Phases 7–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Migrations:** `init_phase2_identity_orgs`, `add_phase3_accounting_core`, `add_phase6_adjustments` + RBAC seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2 Tables

- **Identity & Sessions:** `User`, `Session` (SHA-256 token hash, expiration, `revokedAt`)
- **RBAC:** `Role` (`OWNER`, `ADMIN`, `ACCOUNTANT`, `AUDITOR`, `VIEWER`), `Permission`, `RolePermission`, `UserOrganisationRole`
- **Multi-Tenancy & Entities:** `Organisation`, `Entity` (separating `accountingFramework`, `legalJurisdiction`, and `baseCurrency`), `Branch`
- **Fiscal Calendar & Audit:** `FinancialYear`, `AccountingPeriod` (`OPEN | LOCKED | CLOSED`), `AuditLog`

## Implemented Phase 3 Tables

- **Chart of Accounts:** `Account` (self-referencing `parentId`, `AccountType`, `NormalBalance`, `AccountClassification`, `isGroup`, `BigInt openingBalanceMinor`, `openingBalanceSide`)
- **Vouchers & Journals:** `Voucher` (`VoucherType` 13 types, `VoucherStatus` `DRAFT | POSTED | REVERSED`, `BigInt totalDebitMinor`, `BigInt totalCreditMinor`, `reversedByVoucherId`), `VoucherLine` (`BigInt debitMinor`, `BigInt creditMinor`)
- **General Ledger:** `LedgerEntry` (immutable posting rows linked to `Entity`, `AccountingPeriod`, `Account`, `Voucher`, `VoucherLine`)

## Implemented Phase 6 Tables

- **Accounting Adjustments:** `AdjustmentSchedule` (`AdjustmentType`, `DepreciationMethod`, `standardReference`, debit/credit account FKs, `BigInt totalAmountMinor`, `BigInt residualValueMinor`, `usefulLifePeriods`, `annualRateBps`, `BigInt recognizedMinor`), `AdjustmentRun` (links `scheduleId`, `accountingPeriodId`, and posted `voucherId`, unique per `[scheduleId, accountingPeriodId]`)

## Planned Core Entities for Phase 7+ (`MASTER_SPEC.md` PART 19)

- **Standards & Reporting:** `Standards`, `Standard Versions`, `Official Sources`, `Accounting Policies`, `Account Mappings`, `Financial Statements`, `Equity Movements`, `Disclosures`, `Reconciliations`
- **Tax, Compliance & Learning:** `Tax Rules`, `Compliance Rules`, `Documents`, `Approvals`, `Learning Courses`, `Questions`, `Exam Attempts`
