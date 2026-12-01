# Milestone 6 Requirements — Phase 8: Cross-Statement Reconciliation

Scoped strictly to **Phase 8** per `MASTER_SPEC.md` (PART 9, 19, 20, 21, 22, 23).

## Phase 8: Cross-Statement Reconciliation

- [x] **P8-01 (Pure Reconciliation Engine in `@ledgerx/reporting-core`):** Implement `runCrossStatementReconciliation` connecting TB→BS, P&L→Equity, OCI→SoCE, Cash Flow→Cash, PPE Note→BS, Tax Expense→Disclosures, and Equity Movements→SoCE, plus unmapped-account and incomplete-disclosure detectors, enforcing `isReadyForRelease === false` if any mandatory check fails.
- [x] **P8-02 (Reconciliation Schema & API Module):** Add `ReconciliationRun` model to `apps/api/prisma/schema.prisma`, apply migration, and implement `ReconciliationModule` (`GET /live`, `POST /run`, `GET /history`) with `AuditLog` recording and unit tests.
- [x] **P8-03 (Reconciliation Frontend UI & Studio Gate):** Build `ReconciliationPage` (`/modules/reconciliation`), integrate release-readiness gate banner into `FinancialStatementStudioPage`, add component tests, and verify full workspace build, typecheck, and tests.

## Out of Scope (Deferred to Phase 9+)
- Standards Intelligence (Phase 9)
- Schedule III & CARO (Phase 10)
- IFRS & IFRS 18 (Phase 11)
