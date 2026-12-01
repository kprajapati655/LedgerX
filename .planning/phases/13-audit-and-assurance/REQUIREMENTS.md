# Milestone 11 Requirements — Phase 13: Audit and Assurance

Scoped strictly to **Phase 13** per `MASTER_SPEC.md` (PART 13, 19, 20, 21, 22, 23).

## Phase 13: Audit and Assurance

- [x] **P13-01 (Pure Audit & Assurance Engine + Tamper-Evident Hash Chain):** Implement materiality computation (overall, performance, trivial), risk matrix (inherent × control → detection & approach), sampling calculator, audit opinion evaluator, and SHA-256 tamper-evident audit log hash-chain builder/verifier in `@ledgerx/reporting-core`, plus shared contracts (`@ledgerx/shared`) and Zod schemas (`@ledgerx/validation`) with unit tests.
- [x] **P13-02 (Audit & Assurance Schema, Tamper-Evident AuditLog & API Module):** Extend `AuditLog` with hash-chain fields (`sequenceNumber`, `previousHash`, `entryHash`), add `AuditEngagement`, `AuditRiskAssessment`, `AuditProgrammeItem`, `AuditWorkingPaper`, `AuditObservation`, and `AuditReport` models to `apps/api/prisma/schema.prisma`, apply migration `add_phase13_audit_assurance`, and implement `AuditModule` (`/audit/*`) covering Planning, Programme, Risk Assessment, Materiality, Internal Controls, Control Testing, Substantive Procedures, Sampling, Vouching, Verification, Audit Evidence, Working Papers, Exceptions, Observations, Management Responses, Conclusions, Reports, and tamper-evident log verification, with unit tests.
- [x] **P13-03 (Audit & Assurance Frontend UI & Verification):** Build `AuditAssurancePage` (`/modules/audit`) with tabs for Planning & Materiality, Programme & Sampling/Vouching, Working Papers & Observations/Management Responses, and Conclusions/Audit Reports + Tamper-Evident Audit Log Verifier, plus component tests and full workspace `build`, `typecheck`, and `test` verification.

## Out of Scope (Deferred to Phase 14+)
- Taxation (GST, TDS, TCS, Income Tax, Current/Deferred Tax) (Phase 14)
- Financial & Management Analysis, Business Management, Learning Academy, Consolidation (Phases 15–18)
