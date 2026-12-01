# Milestone 13 Requirements — Phase 15: Financial and Management Analysis

Scoped strictly to **Phase 15** per `MASTER_SPEC.md` (PART 15, 19, 20, 21, 22, 23).

## Phase 15: Financial and Management Analysis

- [x] **P15-01 (Pure Financial & Management Analysis Engine):** Implement Ratio Analysis, Profitability, Liquidity, Solvency, Working Capital, EBITDA, EPS, ROE, ROA, ROCE, Budgeting/Forecasting/Variance, Cost Accounting (Marginal, Absorption, Standard Costing), Break-even/CVP, and Capital Budgeting (NPV, IRR) in `@ledgerx/reporting-core`, ensuring every calculation exposes its formula and source figures, plus shared contracts (`@ledgerx/shared`), Zod schemas (`@ledgerx/validation`), and unit tests.
- [x] **P15-02 (Analysis Schema, Migration & API Module):** Add `BudgetPlan` and `CapitalBudgetProject` models to `apps/api/prisma/schema.prisma`, apply migration `add_phase15_financial_analysis`, and implement `AnalysisModule` (`/analysis/ratios`, `/budgets`, `/forecast`, `/costing`, `/capital-budgeting`) with live ledger integration, `AuditLog` recording, and unit tests.
- [x] **P15-03 (Financial Analysis Frontend UI & Verification):** Build `FinancialAnalysisPage` (`/modules/analysis`) displaying every calculation's formula and source figures across Ratios/Returns, Budgeting/Forecasting/Variance, Cost Accounting/CVP, and Capital Budgeting (NPV/IRR), plus component tests and full workspace `build`, `typecheck`, and `test` verification.

## Out of Scope (Deferred to Phase 16+)
- Business Management modules (Phase 16)
- Commerce Learning Academy, Multi-Entity Consolidation, Production Security (Phases 17–19)
