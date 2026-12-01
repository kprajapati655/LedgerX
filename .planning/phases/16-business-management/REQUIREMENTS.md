# Milestone 14 Requirements — Phase 16: Business Management

Scoped strictly to **Phase 16** per `MASTER_SPEC.md` (PART 16, 19, 20, 21, 22, 23).

## Phase 16: Business Management

- [x] **P16-01 (Pure Business Operations & Stock Valuation Engine):** Implement FIFO and Weighted Average stock valuation, Receivables/Payables aging, and balanced double-entry accounting integration builders (`SALE`, `PURCHASE`, `RECEIPT`, `PAYMENT`, `PAYROLL`, `FIXED_ASSET_ACQUISITION`) in `@ledgerx/accounting-core`, plus shared contracts (`@ledgerx/shared`), Zod schemas (`@ledgerx/validation`), and unit tests.
- [x] **P16-02 (Business Management Schema, Migration & API Module):** Add `BusinessParty`, `Warehouse`, `InventoryItem`, `BusinessOrder`, `TreasuryAccount`, `FixedAssetItem`, `PayrollRun`, and `ResponsibilityCentre` models to `apps/api/prisma/schema.prisma`, apply migration `add_phase16_business_management`, and implement `BusinessModule` (`/business/*`) covering Customers, Vendors, Sales, Purchases, Inventory, Warehouses, Stock Valuation, Orders, Billing, Receivables, Payables, Cash Management, Bank Management, Fixed Assets, Payroll Integration, Cost Centres, Profit Centres, and Budget Management with accounting integration and unit tests.
- [x] **P16-03 (Business Management Frontend UI & Verification):** Build `BusinessManagementPage` (`/modules/business`) with tabs covering all 18 PART 16 modules and accounting integration, wire navigation & routing, add component tests, and run full workspace `build`, `typecheck`, and `test` verification.

## Out of Scope (Deferred to Phase 17+)
- Commerce Learning Academy (Phase 17)
- Multi-Entity Consolidation & Production Security (Phases 18–19)
