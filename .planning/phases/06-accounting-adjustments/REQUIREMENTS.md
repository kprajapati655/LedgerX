# Milestone 4 Requirements — Phase 6: Accounting Adjustments

Scoped strictly to **Phase 6** per `MASTER_SPEC.md` (PART 6, 19, 20, 21, 22, 23).

## Phase 6: Accounting Adjustments

- [x] **P6-01 (Pure Adjustment Engines in `@ledgerx/accounting-core`):** Implement deterministic integer minor-unit engines for Depreciation (SLM & WDV), Amortisation, Accruals, Prepayments, and Provisions / Expected Credit Losses (ECL), plus `buildAdjustmentVoucherLines`, with full unit tests.
- [x] **P6-02 (Adjustment Schema & RBAC):** Add `AdjustmentType`, `DepreciationMethod`, `AdjustmentSchedule`, and `AdjustmentRun` models to `apps/api/prisma/schema.prisma`, apply migration, and seed `adjustment:read`, `adjustment:manage`, and `adjustment:post` permissions.
- [x] **P6-03 (Adjustments API Module):** Implement `AdjustmentsModule` (`GET`/`POST` schedules, `POST /run` executing period calculation, generating a balanced `ADJUSTMENT` voucher, posting to `LedgerEntry` when `OPEN`, and recording `AuditLog`).
- [x] **P6-04 (Adjustments Frontend UI & Navigation):** Build `AdjustmentsPage` (`/modules/adjustments`) with schedule creation, calculation preview, period run execution, and navigation integration.
- [x] **P6-05 (Verification & Documentation):** Pass all unit tests, workspace `build` and `typecheck`, and update `DATABASE_SCHEMA.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, and `.planning/STATE.md`.

## Out of Scope (Deferred to Phase 7+)
- Financial Statement Studio & Cross-Statement Reconciliation (Phases 7–8)
- Standards Intelligence, Schedule III, Audit, Taxation, Learning Academy (Phases 9–17)
