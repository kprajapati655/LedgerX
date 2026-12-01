# Milestone 8 Requirements — Phase 10: Schedule III and CARO

Scoped strictly to **Phase 10** per `MASTER_SPEC.md` (PART 10, 19, 20, 21, 22, 23).

## Phase 10: Schedule III and CARO

- [x] **P10-01 (Pure Schedule III & CARO Engine in `@ledgerx/reporting-core`):** Implement Division I, Division II, and Division III statement generators with comparative columns, Current/Non-Current (and Division III Financial/Non-Financial) classifications, compliance validation, and company-specific CARO 2020 applicability rules with unit tests.
- [x] **P10-02 (Schedule III & CARO Schema & API):** Add `EntityComplianceProfile` and `CaroClauseAssessment` to `apps/api/prisma/schema.prisma`, apply migration, and implement `ScheduleIiiModule` (`/profile`, `/statements`, `/caro`) with `AuditLog` recording and unit tests.
- [x] **P10-03 (Schedule III & CARO Frontend UI & Verification):** Build `ScheduleIIIPage` (`/modules/schedule-iii`) with Applicability/CARO, Division-specific Balance Sheet & P&L (with comparative figures), and CARO 2020 Checklist tabs, plus component tests and full workspace verification.

## Out of Scope (Deferred to Phase 11+)
- IFRS 18 presentation engine (Phase 11)
- Source Document Simulator & Voucher Lab (Phase 12)
- Full Audit & Assurance suite, Taxation, Learning Academy (Phases 13–18)
