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
## Release-readiness checkpoint — TASK-008 (2026-12-18)

- **Verified fact:** The active project path is E:\\hadex\\hadman factor; the current release-readiness sequence resumes at TASK-008 after the recorded TASK-006 dependency alignment.
- **Verified fact:** app.json currently points both expo.icon and android.adaptiveIcon.foregroundImage to assets/icon.png. The splash configuration has only contain mode and a white background, with no Expo splash image path.
- **Verified fact:** The Android splash window style references a generic splashscreen_logo resource, visually inspected as a grid/target placeholder.
- **Verified fact:** assets/Icon/icon.png is a different receipt/currency icon and was already modified in Git before the 2026-12-18 assessment. Preserve this user change; do not overwrite it or assume it is the approved primary icon.
- **Verified fact:** Current Git status showed pre-existing modifications in .expo/devices.json, RELEASE_READINESS_ROADMAP.md, and assets/Icon/icon.png. No application files were changed during the TASK-008 assessment.
- **Open question:** Which icon asset is the user's approved canonical brand source: assets/icon.png or assets/Icon/icon.png?
- **Accepted workflow constraint:** No code or asset changes before presenting diagnosis/proposal and receiving explicit approval. APK/AAB creation remains user-owned and GitHub Actions-only.

## TASK-008 implementation checkpoint — 2026-12-18

- **User-confirmed:** The official Hadman Factor icon is the user's dollar/receipt artwork at `assets/Icon/icon.png`; keep the original asset unchanged.
- **Verified implementation:** `app.json` now uses `assets/icon-square.png` for `expo.icon` and `expo.splash.image`, and the existing `assets/icon-foreground.png` for Android adaptive foreground.
- **Verified generated assets:** `assets/icon-square.png` is a 1024×1024 RGB square derived from the user's original image by centering it on a white square canvas. Five native `splashscreen_logo.png` resources were regenerated at Android density sizes 288, 432, 576, 864, and 1152 pixels.
- **Verification:** Expo public config command succeeded and reported the intended paths; PNG dimensions/formats and `git diff --check` passed.
- **Remaining:** Real-device inspection after the user's GitHub Actions build is still required for launcher/adaptive mask and splash appearance. APK/AAB must not be built locally.
- **Supersedes prior open question:** The canonical icon choice is no longer open; the user explicitly selected the dollar icon in `assets/Icon/icon.png`.

## TASK-011 — Initial test-coverage assessment (2026-12-18)

- **User-confirmed scope (latest correction, 2026-12-18):** Review and design automated test coverage for financial calculations/discount/tax; zero and negative integer values where applicable; save/restore; customer-invoice-payment relationships; SQLite/migrations; image persistence; and Google-account Backup state. Decimal-number support is not a requirement and decimal test cases are out of scope. This latest correction supersedes the earlier assessment wording that included decimal values.
- **Verified infrastructure:** `package.json` has no test script and no declared test-runner or testing-library devDependencies. The project root and `src` listings contain no dedicated test or `__tests__` directories. The current GitHub Actions workflow installs dependencies and builds APKs but runs no automated test command.
- **Verified numeric behavior:** `src/utils/numberUtils.ts` implements `parseNumber` with `parseInt`, consistent with the user's integer-only requirement; decimal fractions are outside scope and are not a defect. InvoiceScreen currently strips non-digits from quantity, unit-price, discount, and tax-percent inputs; negative UI entry is therefore not supported by those fields as currently written. This is an assessment finding, not an approved change.
- **Verified migration/storage structure:** SQLite initialization creates customers, invoices, invoice_items, payments, and app_meta; initial import is guarded by `sqlite_initial_import_v1` and uses `migrationValidation.ts`. Invoice items reference invoices with ON DELETE CASCADE; invoice/payment customer_id columns do not declare customer foreign keys.
- **Verified image handling:** Shared `ImageUpload` uses Expo ImagePicker. Database normalization persists customer avatars, invoice seller logo/seal/signature, and payment attachments. A missing external file URI is currently returned unchanged by `persistImage`, so cache-file disappearance should be covered by tests.
- **Verified Google Drive risk to test:** `createDriveBackup(snapshot, expectedAccountId)` currently calls `ensureAppFolder()` and `findBackupToUpdate(folderId)` without forwarding `expectedAccountId`; later PATCH/POST upload requests also omit it. The caller in `database.ts` supplies the account ID, but the guard is not propagated through the complete upload path. Treat account-switch-during-backup as a high-priority regression test.
- **Status:** Assessment only. No application source, dependency, workflow, signing setting, or user data was changed; no test framework was installed and no APK/AAB was built. Test-framework selection and implementation remain pending explicit approval.

## TASK-011 — Jest foundation and initial numeric tests (2026-12-18)

- User approved implementation of the TASK-011 test plan.
- Installed dev dependencies: jest-expo 58.0.17, Jest 30.5.2, @types/jest 30.0.0. Verified with npm ls; Expo SDK 58 / React Native 0.88.2 peer compatibility checked.
- Added npm test script and Jest preset configuration in package.json.
- Added initial numberUtils tests under src/utils/__tests__/numberUtils.test.ts.
- Initial numeric test run: 1 suite passed, 9 tests passed, 2 decimal TODOs. **Superseded by the user's explicit correction (2026-12-18):** decimal support is not required, so both decimal TODOs and the decimal-formatting test were removed. The updated run passes 1 suite with 8 tests and 0 TODOs. No application calculation code was modified; `parseInt` is not treated as a defect for the integer-only requirement.
- Added npm test -- --ci to .github/workflows/build-apk.yml before Java/Gradle setup. APK/AAB creation remains GitHub Actions only; no local Android build was run.
- Updated RELEASE_READINESS_ROADMAP.md. Remaining TASK-011 coverage: invoice financial calculations, storage/restore, customer-invoice-payment relations, SQLite/migrations, image persistence, Google account switching/backup state.
- git diff --check completed without whitespace errors; CRLF conversion notices are informational.

## TASK-011 — Storage wrapper tests (2026-12-18)

- **Verified fact:** Added `src/utils/__tests__/storage.test.ts` with mocked storage-boundary coverage for customer, invoice, and payment save/restore paths, payment image attachment persistence, and consistent customer IDs across related invoice/payment records.
- **Verified test result:** `npm test -- --ci && npx tsc --noEmit` exited 0; 4 suites and 35 tests passed; TypeScript passed.
- **Coverage limitation:** These tests validate storage wrapper behavior with a mocked database and file-system boundary. They do not establish real SQLite persistence, foreign-key behavior, process restart recovery, or device file persistence. Those remain open for subsequent TASK-011 stages.
- **Scope:** No production logic changed in this checkpoint. No local APK/AAB build, commit, or push.

## TASK-011 — SQLite integration test checkpoint (2026-12-18)

- **User-approved scope:** Prepare a test-only SQLite environment and verify migration, foreign-key cascade, transaction rollback, and snapshot-restore rollback without changing application behavior.
- **Verified:** Node.js v24.22.1 provides the built-in `node:sqlite` module; an in-memory SQLite smoke test passed. The GitHub Actions workflow currently uses Node.js 22. No additional dependency was installed.
- **Test-only files:** `src/utils/__tests__/expoSqliteTestAdapter.ts`, `src/utils/__tests__/node-sqlite.d.ts`, and `src/utils/__tests__/databaseSqlite.integration.test.ts`.
- **Coverage:** AsyncStorage-to-SQLite migration; `PRAGMA foreign_keys=ON`; invoice-item `ON DELETE CASCADE`; rollback of a failed invoice write; restore rollback after a forced AsyncStorage settings-write failure, including restoration of prior records and settings.
- **Resolver detail:** Jest selected sibling `database.js` before `database.ts` for an extensionless test import. The test explicitly loads `database.ts`. Expo Metro's default source extension order was verified as `ts`, `tsx`, then `js`; this was a Jest resolver issue, not evidence that the Android app loads the JavaScript mock.
- **Final verification:** `npm test -- --ci && npx tsc --noEmit` passed: 5 suites, 36 tests, TypeScript exit 0.
- **Limitations:** The test adapter executes on a real Node SQLite engine but does not exercise Expo's native bridge. Device-side SQLite verification, actual image-file persistence, and Google Drive account-switch coverage remain open.
- **Scope confirmation:** No production application logic, dependency versions, workflow, user data, local database, images, signing files, APK/AAB, commit, or push changed.
