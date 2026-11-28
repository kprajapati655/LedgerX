# LedgerX — Accounting Rules & Invariants

**Status:** Foundation types and double-entry validation implemented in `packages/accounting-core` (Phase 0). Full posting, ledger, and adjustment engines are scheduled for Phases 3–6.

## Fundamental Invariants

1. **Double-Entry Balance:** For every journal or voucher, `TOTAL DEBIT === TOTAL CREDIT` strictly.
2. **Exact Monetary Arithmetic:** All monetary calculations in `accounting-core` must use exact integer minor units (e.g., paise/cents) or arbitrary-precision decimals — never IEEE-754 floating-point arithmetic.
3. **Valid Line Semantics:**
   - A journal entry must contain at least 2 lines.
   - Each line must have a non-negative integer amount.
   - A single line cannot carry both a non-zero debit and a non-zero credit simultaneously, nor can both be zero.
4. **Immutability of Posted Records:** Posted vouchers and ledger entries are never silently deleted or mutated; corrections must be recorded via controlled reversal or adjustment entries with full audit trail.
5. **Account Classification & Normal Balances:**
   - `ASSET` → Normal `DEBIT`
   - `EXPENSE` → Normal `DEBIT`
   - `LIABILITY` → Normal `CREDIT`
   - `EQUITY` → Normal `CREDIT`
   - `INCOME` → Normal `CREDIT`
6. **Supported Voucher Types (PART 5):**
   `SALES`, `PURCHASE`, `RECEIPT`, `PAYMENT`, `CONTRA`, `JOURNAL`, `DEBIT_NOTE`, `CREDIT_NOTE`, `CASH`, `BANK`, `ADJUSTMENT`, `OPENING_BALANCE`, `REVERSAL`.
