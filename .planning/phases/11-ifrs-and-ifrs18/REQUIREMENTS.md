# Milestone 9 Requirements — Phase 11: IFRS and IFRS 18

Scoped strictly to **Phase 11** per `MASTER_SPEC.md` (PART 11, 19, 20, 21, 22, 23).

## Phase 11: IFRS and IFRS 18

- [x] **P11-01 (Separate IFRS 18 Reporting Engine in `@ledgerx/reporting-core`):** Implement `buildIfrs18Statement` supporting Operating, Investing, Financing, Income Taxes, and Discontinued Operations categories; mandatory Operating Profit and Profit Before Financing and Income Taxes subtotals; 1 January 2027 effective date + early application tracking; MPM reconciliations; aggregation/disaggregation; and transition comparison with unit tests.
- [x] **P11-02 (IFRS 18 Schema & API Module):** Add `Ifrs18EntityConfig`, `Ifrs18AccountClassification`, and `Ifrs18Mpm` models to `apps/api/prisma/schema.prisma`, apply migration, and implement separate `Ifrs18Module` (`/config`, `/classifications`, `/mpms`, `/statement`) with `AuditLog` recording and unit tests.
- [x] **P11-03 (IFRS 18 Frontend UI & Verification):** Build `Ifrs18Page` (`/modules/ifrs18`) with IFRS 18 P&L, Category Classification, MPM Reconciliations, and Transition/Effective Date tabs, plus component tests and full workspace verification.

## Out of Scope (Deferred to Phase 12+)
- Source Document Simulator & Real Voucher Lab (Phase 12)
- Audit & Assurance, Taxation, Financial Analysis, Learning Academy (Phases 13–18)
