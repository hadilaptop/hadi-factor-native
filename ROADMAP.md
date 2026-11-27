# Roadmap — Hadi Factor Native

- Updated: 2026-11-26
- Scope: Add invoice-level discount and percentage tax to invoice creation/editing, preview, and saved totals.
- Status: Requested implementation completed; static type-check is still blocked by three pre-existing errors outside scope.

## P1 — Invoice adjustment flow

### TASK-001 — Add the “تخفیف و مالیات” form section (BUG-001)
- Status: Completed in `src/screens/InvoiceScreen.tsx`.
- Implemented: Separate gradient card immediately before the total card; Rial discount input prefixed with a minus sign; percentage tax input; edit-mode initialization.
- Calculation rule: Apply discount to the item subtotal first; calculate tax on the non-negative discounted subtotal; final total is discounted subtotal plus calculated tax.
- Verification: Five calculation cases passed (zero, discount-only, tax-only, combined, discount greater than subtotal).

### TASK-002 — Connect live values to preview and save (BUG-002, BUG-003)
- Status: Completed in `src/screens/InvoiceScreen.tsx`.
- Implemented: Live values flow into preview; final total is used for the total card, amount-in-words, and saved `amount`; `discountAmount`, `taxPercent`, and `taxAmount` are persisted.
- Data compatibility: Existing optional invoice fields are reused; no schema migration or unrelated storage changes.
- Verification: Source read-back confirmed the preview props and save payload.

## P2 — Existing unrelated type-check failures (BUG-004)
- Status: Deferred / out of scope.
- Affected area: `src/components/CompanySeal.tsx`, `src/screens/SettingsScreen.tsx`.
- `npx tsc --noEmit` still reports the same three pre-existing TS2551 errors involving `StyleSheet.absoluteFillObject`; no diagnostic points to the modified invoice screen.
- Do not modify these files without separate approval.

## Regression checkpoint
- Invoice preview, saved invoice amount, customer ledger, and statement breakdown use the established final amount and adjustment fields.
- Only `src/screens/InvoiceScreen.tsx` was changed among application source files.
- Runtime/device verification remains pending.
- No unrelated invoice layout, customer data, storage schema, settings, or generated Android artifacts were changed.
