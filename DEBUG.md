# Debug Register — Hadi Factor Native

- Assessment date: 2026-11-26
- Scope: Invoice creation/edit form, invoice preview, persistence, and existing invoice detail displays.
- Assessment status: Focused assessment and requested implementation completed; runtime/device verification remains pending.
- Exclusions: `node_modules`, `.expo`, `.git`, generated `dist` output, Android build artifacts, and binary assets were not inspected because they are generated/dependency/binary content.

## BUG-001 — Discount and tax inputs were missing from the invoice form

- Severity: Medium
- Priority: P1
- Status: Fixed in `src/screens/InvoiceScreen.tsx`
- Implemented: Added a separate “تخفیف و مالیات” gradient card immediately before the total card, with a Rial discount input prefixed by a minus sign and a percentage tax input. Both fields initialize from the invoice being edited.
- Calculation: `taxableBase = max(0, grandTotal - discountAmount)`; `taxAmount = round(taxableBase * taxPercent / 100)`; `finalTotal = taxableBase + taxAmount`.
- Verification: Five calculation scenarios passed, including discount greater than subtotal.

## BUG-002 — Invoice preview used stale adjustment values

- Severity: Medium
- Priority: P1
- Status: Fixed in `src/screens/InvoiceScreen.tsx`
- Implemented: Preview now receives live discount, tax percentage, calculated tax amount, final total, and amount-in-words based on the final total.
- Verification: Read-back review confirmed live form state is wired to the preview props. Device/UI rendering was not exercised.

## BUG-003 — Saved invoice amount ignored discount and tax

- Severity: High
- Priority: P1
- Status: Fixed in `src/screens/InvoiceScreen.tsx`
- Implemented: Save payload now stores the adjusted `amount` plus `discountAmount`, `taxPercent`, and `taxAmount`.
- Data compatibility: Existing optional fields and JSON persistence are reused; no schema migration or unrelated storage changes were made.
- Verification: Read-back review confirmed the persisted object fields.

## BUG-004 — Existing TypeScript errors outside the requested feature

- Severity: Medium
- Priority: P2
- Status: Confirmed, pre-existing baseline; left unchanged
- Affected files: `src/components/CompanySeal.tsx:64`; `src/screens/SettingsScreen.tsx:617,625`
- Observed: `npx tsc --noEmit` exits with code 2 due to three TS2551 errors: `StyleSheet.absoluteFillObject` is not present in the installed React Native typings (suggestion: `absoluteFill`).
- Scope decision: These unrelated files were not modified.

## Verification results

- Calculation scenarios: Passed 5/5 (zero adjustments; discount only; tax only; discount plus tax; discount exceeding subtotal).
- Command: `npx tsc --noEmit`
- Result: Failed with the same three pre-existing TS2551 diagnostics listed under BUG-004; no diagnostic references `InvoiceScreen.tsx`.
- Runtime/device verification: Not performed.

## Change history

- 2026-11-26: Added invoice discount/tax inputs, derived calculations, adjusted total/amount-in-words, live preview props, and persisted adjustment fields. Only application source file changed: `src/screens/InvoiceScreen.tsx`.
- 2026-11-26: Verified source read-back and calculation scenarios; TypeScript remains blocked by the three unrelated baseline errors.
