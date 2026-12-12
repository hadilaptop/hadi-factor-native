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

## Confirmed Shared Upload Component Requirement

- **User-confirmed:** Every image-upload control in the app must use one shared component, `src/components/ImageUpload.tsx`. Do not add separate upload UI implementations for individual screens or image types.
- **Verified implementation:** Account profile image, payment attachment, company logo, and manager signature already use `ImageUpload`. The settings seal now also uses it.
- **Verified implementation:** `ImageUpload` supports custom preview content, custom removal behavior, and a custom selection-request callback while retaining its shared frame, preview, delete button, and built-in gallery picker. This allows ready-seal templates and gallery selection to share the same upload component.
- **Scope rule:** Keep type-specific behavior (such as rendering a ready seal template) in the calling screen, but keep the upload surface and gallery-selection mechanism centralized in `ImageUpload`.

## Verified Invoice Signature Flow

- **Verified implementation (2026-11-30):** `SettingsScreen.tsx` stores the company signature under AsyncStorage key `companySignature` using the existing native image-persistence helper.
- **Verified implementation:** `InvoiceScreen.tsx` loads `companySignature` into `sellerSignature` state for new invoices, passes it to `InvoicePreview`, and includes it in the invoice save payload.
- **Verified implementation:** When editing an invoice, its defined `sellerSignature` value takes precedence over the current company setting, including an explicit `null` value.
- **Verified implementation:** `StoredInvoice` and the database image normalization already support `sellerSignature`; no database schema change was required.
- **Verification:** `npx tsc --noEmit` passed on 2026-11-30. Runtime preview and save/reopen behavior still require device verification.
