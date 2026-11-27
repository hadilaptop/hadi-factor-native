# Project Memory

- Project: Hadi Factor Native
- Root: `E:\\hadex\\hadi factor native`
- Bootstrap: 2026-11-26
- Evidence: Hadex project context and current root listing.
- Status: Initial memory bootstrap; technical details pending inspection.

## Reading order
1. `PROJECT_BRIEF.md`
2. `PROJECT_STATUS.md`
3. `DEVELOPMENT_RULES.md`
4. `ARCHITECTURE.md`
5. `TECHNICAL.md`
6. `DECISIONS.md`

## Evidence policy
Distinguish user-confirmed requirements from verified implementation facts, hypotheses, and open questions. Verify current code before relying on historical implementation notes.

## Confirmed Invoice UI Requirements

- **User-confirmed:** In the invoice discount field, the minus sign must be part of the same text input value, immediately following the entered number. It must remain present and must not be removable by editing. Do not create a separate overlay, measured text, width-tracking state, or separate sign component.
- **Verified implementation:** `src/screens/InvoiceScreen.tsx` renders the value as `${discountInput}-` and strips non-digit characters in `onChangeText`, keeping the stored `discountInput` unsigned for calculations. The former width-measurement/overlay implementation has been superseded.
