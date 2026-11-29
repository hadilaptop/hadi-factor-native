# Roadmap — Hadi Factor Native

- Updated: 2026-11-27
- Scope: Invoice adjustment flow and seal absolute-fill TypeScript fix.
- Status: Requested source changes completed; TypeScript check passes. Runtime/device verification remains pending.

## P1 — Invoice adjustment flow

### TASK-001 — Add the “تخفیف و مالیات” form section (BUG-001)
- Status: Completed in `src/screens/InvoiceScreen.tsx`.
- Implemented: Separate gradient card immediately before the total card; Rial discount input prefixed by a minus sign; percentage tax input; edit-mode initialization.
- Calculation rule: Apply discount to the item subtotal first; calculate tax on the non-negative discounted subtotal; final total is discounted subtotal plus calculated tax.
- Verification: Five calculation cases passed (zero, discount-only, tax-only, combined, discount greater than subtotal).

### TASK-002 — Connect live values to preview and save (BUG-002, BUG-003)
- Status: Completed in `src/screens/InvoiceScreen.tsx`.
- Implemented: Live values flow into preview; final total is used for the total card, amount-in-words, and saved `amount`; `discountAmount`, `taxPercent`, and `taxAmount` are persisted.
- Data compatibility: Existing optional invoice fields are reused; no schema migration or unrelated storage changes.
- Verification: Source read-back confirmed the preview props and save payload.

## P2 — Seal absolute-fill TypeScript errors (BUG-004)

### TASK-003 — Replace unavailable StyleSheet member in seal styles
- Status: Completed.
- Affected files: `src/components/CompanySeal.tsx`, `src/screens/SettingsScreen.tsx`.
- Implemented: Replaced exactly three `StyleSheet.absoluteFillObject` references with `StyleSheet.absoluteFill` (one in CompanySeal and two in SettingsScreen).
- Risk: Low; original absolute-fill object spread and layout positions were retained.
- Verification: Both files read back successfully; no old references remain. `npx tsc --noEmit` passed with exit code 0.

## Regression checkpoint

- Invoice preview, saved invoice amount, customer ledger, and statement breakdown use the established final amount and adjustment fields.
- Previous invoice work changed only `src/screens/InvoiceScreen.tsx`.
- Seal rendering logic, template selection, dimensions, and unrelated settings styles were not changed by TASK-003.
- Runtime/device verification of invoice and seal rendering remains pending.
