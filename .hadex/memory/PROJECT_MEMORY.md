# Project Memory

- Project: Hadman Factor
- Root: `E:\\hadex\\hadman factor`
- Bootstrap: 2026-11-26; current identity reconciled 2026-12-16.
- Evidence: Current Hadex project context and root listing; user-confirmed current product name and project history.
- Status: Active release-readiness review. Detailed memory files listed below may not yet exist; verify the current filesystem before attempting to load them.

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

## Confirmed Invoice New-Customer Save Behavior

- **User-confirmed (2026-12-16):** In a new invoice, when the customer selector is set to «مشتری جدید» and the buyer name has been entered, pressing the green save button must first ask whether to register the new customer. The confirmation must provide «ثبت» and «انصراف» actions.
- **Expected behavior:** «انصراف» saves neither the customer nor the invoice. «ثبت» creates the customer in the customer list using the entered buyer name and details, then saves the invoice linked to that customer's real ID.
- **Duplicate handling:** Do not create a duplicate customer name; tell the user to select the already-registered customer.
- **Verified implementation (2026-12-16):** InvoiceScreen now uses the App customer-save callback, obtains the next customer code, computes the next invoice number for that code, and stores the invoice with the new customer's ID. Runtime/device verification remains pending.

## Confirmed Shared Upload Component Requirement

- **User-confirmed:** Every image-upload control in the app must use one shared component, `src/components/ImageUpload.tsx`. Do not add separate upload UI implementations for individual screens or image types.
- **Verified implementation:** Account profile image, payment attachment, company logo, and manager signature already use `ImageUpload`. The settings seal now also uses it.
- **Verified implementation:** `ImageUpload` supports custom preview content, custom removal behavior, and a custom selection-request callback while retaining its shared frame, preview, delete button, and built-in gallery picker. This allows ready-seal templates and gallery selection to share the same upload component.
- **Scope rule:** Keep type-specific behavior (such as rendering a ready seal template) in the calling screen, but keep the upload surface and gallery-selection mechanism centralized in `ImageUpload`.
- **Verified persistence rule (2026-12-16):** All user-selected gallery image URIs must be copied into app-owned `FileSystem.documentDirectory` storage before their record is persisted. The shared database normalization path now applies this to customer avatars, invoice seller logo/seal/signature, and payment attachments. Company logo/seal/signature settings already use `nativeDb.persistImage()` when saved. Do not rely on temporary ImagePicker cache URIs as durable references.

## Verified Invoice Signature Flow

- **Verified implementation (2026-11-30):** `SettingsScreen.tsx` stores the company signature under AsyncStorage key `companySignature` using the existing native image-persistence helper.
- **Verified implementation:** `InvoiceScreen.tsx` loads `companySignature` into `sellerSignature` state for new invoices, passes it to `InvoicePreview`, and includes it in the invoice save payload.
- **Verified implementation:** When editing an invoice, its defined `sellerSignature` value takes precedence over the current company setting, including an explicit `null` value.
- **Verified implementation:** `StoredInvoice` and the database image normalization already support `sellerSignature`; no database schema change was required.
- **Verification:** `npx tsc --noEmit` passed on 2026-11-30. Runtime preview and save/reopen behavior still require device verification.
