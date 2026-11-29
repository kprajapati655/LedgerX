# Milestone 3 Requirements — Phase 3: Accounting Core

Scoped strictly to **Phase 3** per `MASTER_SPEC.md` (PART 5, 19, 20, 21, 22, 23).

## Phase 3: Accounting Core

- [x] **P3-01 (Accounting Core Pure Engine):** Extend `packages/accounting-core` with `computeLedgerMovements` (normal-balance-aware running balances), `computeTrialBalance` (closing debit/credit aggregation & equality invariant), and `buildReversalLines`, with comprehensive unit tests.
- [x] **P3-02 (Accounting Core Schema & Permissions):** Add `Account`, `Voucher`, `VoucherLine`, and `LedgerEntry` models (using `BigInt` minor units) to `apps/api/prisma/schema.prisma`, apply migration, and seed Phase 3 RBAC permissions (`account:read`, `account:manage`, `voucher:read`, `voucher:create`, `voucher:post`, `voucher:reverse`, `ledger:read`).
- [x] **P3-03 (Chart of Accounts API):** Implement hierarchical Chart of Accounts CRUD, group vs. postable account enforcement, `NORMAL_BALANCE_BY_ACCOUNT_TYPE` derivation, starter CoA seeding, and `AuditLog` recording.
- [x] **P3-04 (Voucher & Double-Entry Posting Engine API):** Implement Draft Voucher creation, atomic transactional Posting (enforcing `AccountingPeriod.status === 'OPEN'` and `TOTAL DEBIT === TOTAL CREDIT` -> immutable `LedgerEntry` rows), and controlled Reversal (never silent deletion).
- [x] **P3-05 (General Ledger & Trial Balance API):** Implement General Ledger account drill-down with running balances and Trial Balance report endpoint verifying total debit equals total credit.
- [x] **P3-06 (Accounting Core Frontend UI):** Implement `ChartOfAccountsPage`, `VouchersPage` (multi-line composer with live debit/credit balance check, post, and reversal), `GeneralLedgerPage`, and `TrialBalancePage` with right-aligned `tabular-nums` financial tables, plus updated `DashboardPage` readiness.
- [x] **P3-07 (Verification & Documentation):** Pass all unit/integration tests, workspace `build` and `typecheck`, and update `DATABASE_SCHEMA.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, and `.planning/STATE.md`.

## Out of Scope (Deferred to Phase 4+ / 6+)
- Accounting Adjustments engine (accruals, depreciation, prepayments — Phase 6)
- Financial Statement Studio & Cross-Statement Reconciliation (Phases 7–8)
- Standards Intelligence, Schedule III, Audit, Taxation, Learning Academy (Phases 9–17)
