# Milestone 10 Requirements — Phase 12: Source Document Simulator and Voucher Lab

Scoped strictly to **Phase 12** per `MASTER_SPEC.md` (PART 12, 19, 20, 21, 22, 23).

## Phase 12: Source Document Simulator and Voucher Lab

- [x] **P12-01 (Pure Voucher Lab Engine in `@ledgerx/accounting-core`):** Support all 12 source document types and 5 lab modes (`GUIDED`, `PRACTICE`, `EXAMINATION`, `PROFESSIONAL`, `CASE_STUDY`), extraction draft generation (`extractionVerified: false` by default), and double-entry treatment evaluation with unit tests.
- [x] **P12-02 (Source Document Schema & API Module):** Add `SourceDocument` model to `apps/api/prisma/schema.prisma`, apply migration, and implement `VoucherLabModule` (`/scenarios`, `/documents`, `/verify`, `/post`) strictly blocking posting until `extractionVerified === true`, with `AuditLog` recording and unit tests.
- [x] **P12-03 (Voucher Lab Frontend UI & Verification):** Build `VoucherLabPage` (`/modules/voucher-lab`) with mode selector, 12-type document simulator, explicit extraction verification gate, and end-to-end posting to Vouchers/Ledger, plus component tests and full workspace verification.

## Out of Scope (Deferred to Phase 13+)
- Audit & Assurance suite (Phase 13)
- Taxation, Financial Analysis, Business Management, Learning Academy (Phases 14–18)
