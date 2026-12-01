# Milestone 5 Requirements — Phase 7: Financial Statement Studio

Scoped strictly to **Phase 7** per `MASTER_SPEC.md` (PART 8, 19, 20, 21, 22, 23).

## Phase 7: Financial Statement Studio

- [x] **P7-01 (Pure Reporting Engine in `@ledgerx/reporting-core`):** Implement deterministic integer minor-unit generators for Statement of Financial Position (Balance Sheet), Statement of Profit & Loss + OCI, Statement of Changes in Equity, Cash Flow Statement (Indirect Method), and Notes to Accounts schedules, with unit tests.
- [x] **P7-02 (Reporting Schema & RBAC):** Add `AccountMapping` and `DisclosureNote` models to `apps/api/prisma/schema.prisma`, apply migration, and seed `reporting:read` and `reporting:manage` permissions.
- [x] **P7-03 (Financial Statements API Module):** Implement `FinancialStatementsModule` (`GET .../studio`, `GET/PUT .../mappings`, `POST .../notes`) backed by `TrialBalanceService` and `@ledgerx/reporting-core`.
- [x] **P7-04 (Financial Statement Studio UI):** Build tabbed `FinancialStatementStudioPage` (`/modules/financial-statements`) covering Balance Sheet, P&L + OCI, Changes in Equity, Cash Flow, Notes to Accounts, and Account Mappings with right-aligned `tabular-nums` financial tables.
- [x] **P7-05 (Verification & Documentation):** Pass all unit tests, workspace `build` and `typecheck`, and update `DATABASE_SCHEMA.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, and `.planning/STATE.md`.

## Out of Scope (Deferred to Phase 8+)
- Cross-Statement Reconciliation engine (Phase 8)
- Standards Intelligence, Schedule III, IFRS 18 (Phases 9–11)
- Audit, Taxation, Analysis, Learning Academy (Phases 12–18)
