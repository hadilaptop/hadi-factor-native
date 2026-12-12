# Debug Register — Hadi Factor Native

- Assessment date: 2026-11-30
- Scope: Invoice creation/edit form, invoice preview, persistence, existing invoice detail displays, and the focused seal-style TypeScript fix.
- Assessment status: Requested source fixes from prior work completed; TypeScript check previously passed. New signature-display issue diagnosed by source inspection; code fix not yet approved or applied. Runtime/device visual verification remains pending.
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

## BUG-004 — TypeScript errors in seal positioning styles

- Severity: Medium
- Priority: P2
- Status: Fixed in source; type-check passed on 2026-11-27.
- Affected files: `src/components/CompanySeal.tsx`; `src/screens/SettingsScreen.tsx`.
- Observed behavior: `npx tsc --noEmit` previously exited with code 2 and reported three TS2551 diagnostics because the installed React Native 0.88.1 typings do not expose `StyleSheet.absoluteFillObject`; the type checker suggested `StyleSheet.absoluteFill`.
- Confirmed root cause: All three references used the unavailable type member. This was a TypeScript API typing mismatch, not evidence of a runtime layout defect.
- Fix implemented: Replaced exactly one reference in `CompanySeal.tsx` and two references in `SettingsScreen.tsx` with `StyleSheet.absoluteFill`, retaining the original object-spread placement.
- Untouched areas: Seal rendering logic, template selection, component props, colors, dimensions, and unrelated settings styles.
- Verification: Read-back confirmed one replacement in `CompanySeal.tsx`, two in `SettingsScreen.tsx`, and no remaining `StyleSheet.absoluteFillObject` references in either file. `npx tsc --noEmit` passed with exit code 0 and no output.
- Remaining limitation: Runtime/device rendering was not tested.

## BUG-005 — Company signature was not wired into the invoice preview

- Severity: Medium
- Priority: P1
- Status: Fixed in source; static verification passed; device rendering remains unverified.
- Affected file changed: `src/screens/InvoiceScreen.tsx`. Existing support in `src/screens/InvoicePreview.tsx`, `src/storage/invoiceStorage.ts`, and `src/services/database.ts` was reused without modification.
- Observed behavior: The signature selected in Settings did not appear in the invoice preview.
- Expected behavior: The company signature saved in Settings should appear in new invoice previews; invoice-specific signatures should remain intact when editing and reopening saved invoices.
- Confirmed root cause: Settings stored `companySignature`, but InvoiceScreen did not load it into state, passed only `invoiceToEdit?.sellerSignature ?? null` to the preview, and omitted the signature from the save payload.
- Fix implemented:
  - Added `sellerSignature` state initialized from the edited invoice's own signature.
  - Added `companySignature` to the Settings AsyncStorage `multiGet`; when an invoice does not already define `sellerSignature`, the saved company signature becomes the default.
  - Passed the state to `InvoicePreview`.
  - Included `sellerSignature` in the invoice save object.
  - Reused the existing `StoredInvoice.sellerSignature` type and database image normalization, which already supports this field. No schema migration was needed.
- Edit-mode rule: If the edited invoice has a defined signature value (including explicit null), that invoice value takes precedence over the current company setting.
- Verification: Read-back confirmed state, setting load, preview prop, and save payload. `npx tsc --noEmit` passed with exit code 0, no stdout/stderr, and no timeout on 2026-11-30.
- Remaining verification: Runtime/device rendering and actual save/reopen behavior have not yet been exercised.
- Reproduction after fix: Select a signature in Settings, create a new invoice, open preview, then save and reopen it; confirm the footer signature appears and persists.
## Verification results

- Calculation scenarios: Passed 5/5 (zero adjustments; discount only; tax only; discount plus tax; discount exceeding subtotal).
- Baseline command on 2026-11-27: `npx tsc --noEmit` exited 2 with exactly three BUG-004 TS2551 diagnostics.
- Post-fix command on 2026-11-27: `npx tsc --noEmit` exited 0; stdout and stderr were empty.
- BUG-005: Fixed in `src/screens/InvoiceScreen.tsx`; TypeScript check passed (exit code 0). Device preview and save/reopen verification remain pending.
- Runtime/device verification of the seal picker, invoice preview, and signature rendering remains pending.

## Change history

- 2026-11-26: Added invoice discount/tax inputs, derived calculations, adjusted total/amount-in-words, live preview props, and persisted adjustment fields. Only application source file changed: `src/screens/InvoiceScreen.tsx`.
- 2026-11-26: Verified source read-back and calculation scenarios; TypeScript remained blocked by the three TS2551 diagnostics under BUG-004.
- 2026-11-27: Reproduced the three TS2551 errors with the current React Native 0.88.1 typings.
- 2026-11-27: With user approval, replaced the three unavailable style references in `src/components/CompanySeal.tsx` and `src/screens/SettingsScreen.tsx`. Read-back verification passed and `npx tsc --noEmit` passed (exit code 0).
- 2026-11-30: Diagnosed BUG-005 by inspecting SettingsScreen, InvoiceScreen, InvoicePreview, invoice storage, and database image persistence.
- 2026-11-30: With user approval, loaded the company signature into InvoiceScreen state, passed it to InvoicePreview, and included it in the invoice save payload. Read-back verified all wiring; `npx tsc --noEmit` passed (exit code 0). Runtime/device rendering remains unverified.