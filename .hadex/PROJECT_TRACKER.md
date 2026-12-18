# Project Tracker — Hadi Factor Native

## 1. Project Assessment
- **Project root:** `E:\\hadex\\hadi factor native`
- **Assessment date:** 2026-12-12
- **Scope:** Targeted assessment of the Invoice Preview metadata strip (invoice date and invoice number) and its theme background rendering.
- **Structure inspected:** Root project files and directories; `src/screens`; `src/components`; `src/constants`; `scripts`; package dependencies/scripts; `app.json`; `tsconfig.json`; the InvoicePreview implementation.
- **Excluded:** Dependency contents, generated/build output, binary assets, and unrelated application modules; not needed to trace this rendering defect.
- **Assessment status:** Root cause confirmed; approved fix implemented and TypeScript validation passed. Runtime visual confirmation remains open.

## 2. Issue Register

### BUG-INV-PREVIEW-META-GRADIENT — Blue metadata strip gradient is not rendered
- **Severity / priority:** Low / focused UI correction
- **Status:** Implemented; statically verified; runtime visual confirmation pending
- **Affected file:** `src/screens/InvoicePreview.tsx`
- **Observed:** The blue theme assigned a CSS `linear-gradient(...)` string to `themeColors.meta`, then passed that value to React Native `backgroundColor`.
- **Expected:** In the blue invoice theme, the date/number metadata strip displays a left-to-right gradient from `#057aef` to `#069de8`. Other invoice themes retain their existing solid metadata colors.
- **Root cause confidence:** Confirmed. React Native `backgroundColor` does not interpret CSS `linear-gradient()`; nested metadata items also had their own backgrounds which could obscure a parent gradient.
- **Implemented fix:** Imported the installed `expo-linear-gradient` component; represented blue metadata colors as a two-color array; supplied repeated color stops for themes that use a solid metadata color; made the nested metadata item backgrounds transparent. No other invoice theme colors were changed.
- **Dependencies:** `expo-linear-gradient` is listed in package dependencies; `src/expo-linear-gradient.ts` also re-exports its component.
- **Verification criteria:** Source read-back complete; TypeScript check passed. Runtime visual confirmation on a device remains separate.

## 3. Root-Cause Confidence
- **Confirmed:** CSS gradient string was assigned to React Native `backgroundColor`; this cannot render as a gradient.
- **Confirmed:** Metadata child items had their own background styling, so they needed to be transparent to expose the gradient.
- **Verified dependency fact:** `expo-linear-gradient` is installed in `package.json` and re-exported by `src/expo-linear-gradient.ts`.

## 4. Investigation and Change History
- **2026-12-12 — Assessment:** Inspected InvoicePreview theme map, metadata-strip JSX and styles, project dependencies, app configuration, and project structure. No application source modified during assessment.
- **2026-12-12 — Approval:** User approved the narrowly scoped gradient correction in `InvoicePreview.tsx`.
- **2026-12-12 — Implementation:** Updated only `src/screens/InvoicePreview.tsx`: added LinearGradient, changed blue metadata color to `["#057aef", "#069de8"]`, retained solid colors for other themes through repeated gradient stops, and made nested metadata items transparent.
- **2026-12-12 — Verification:** Read the changed source back and confirmed the JSX wrapper and theme values. `npx tsc --noEmit` completed with exit code 0.

## 5. Test Record
- **Static diagnosis:** Confirmed invalid CSS-gradient-to-`backgroundColor` usage before the change.
- **Command:** `npx tsc --noEmit`
- **Working directory:** Project root.
- **Expected:** No TypeScript errors.
- **Actual:** No stdout/stderr; exit code 0; duration approximately 15.3 seconds.
- **Status:** PASS.
- **Runtime visual test:** Not performed; requires running the app on a target device/runtime.

## 6. Regressions and Discoveries
- No additional substantiated defect in the requested metadata-gradient path was identified.
- No TypeScript regression was detected.

## 7. User Test Results
- No post-change runtime result reported yet.

## 8. Risks and Open Items
- Visual appearance still requires runtime confirmation in the target app/device.
- Automated test coverage was not found in the inspected root structure; package scripts expose Expo start/platform commands and no dedicated test/typecheck script.

## 9. Prioritized Roadmap
1. **BUG-INV-PREVIEW-META-GRADIENT:** Implemented; TypeScript validation passed.
2. **Runtime confirmation:** Confirm the blue metadata strip visually in the app and confirm other theme colors remain unchanged.

## 10. Milestones and Replanning
- **M1 — Root cause confirmed and change approved:** 2026-12-12.
- **M2 — Narrow fix implemented and TypeScript validation passed:** 2026-12-12.
- No roadmap replanning required.

## 11. Current Workspace Identity Reconciliation
- **Verified current active project root (2026-12-15):** `E:\\hadex\\hadman factor`.
- **Existing tracker/memory identity:** Still names `Hadi Factor Native` at `E:\\hadex\\hadi factor native`.
- **Status:** This mismatch is unresolved. Existing history above is preserved; do not assume the old root and current root are the same until project identity is reconciled.

## 12. New Issue — Google Drive Sign-In Hangs
- **Issue ID:** BUG-GDRIVE-SIGNIN-HANG
- **Date:** 2026-12-15
- **Severity / priority:** High; blocks Google Drive account connection.
- **Status:** Diagnosis in progress; no application code changed.
- **User-reported behavior:** The Google Drive connection screen remains on “در حال اتصال...” and the feature is unusable.
- **Affected files inspected:** `src/services/googleAuth.ts`, `src/screens/GoogleDriveSettingsScreen.tsx`, `src/services/googleDrive.ts`, `app.json`, `android/app/build.gradle`, `android/app/src/main/AndroidManifest.xml`, `package.json`.
- **Verified implementation facts:**
  - `connectGoogleAccount()` calls `checkPlayServices()`, then `createAccount()` directly, and only calls `presentExplicitSignIn()` if that response is `noSavedCredentialFound`.
  - The installed library is `react-native-nitro-google-signin@2.3.1`; its installed README documents the recommended cascade as `checkPlayServices()` → `signIn()` → `createAccount()` when no saved credential is found → `presentExplicitSignIn()` when still needed.
  - The catch in `connectGoogleAccount()` discards the original exception and replaces it with a generic Persian error. The screen catch also shows only a generic error.
  - There is no stage-level diagnostic logging or timeout around the native sign-in promises. The screen's `finally` resets `googleBusy` only after the awaited connection promise settles; an unresolved native promise therefore leaves the UI busy indefinitely.
  - The current Android package/application ID is `ir.hadonix.hadmanfactor`. The app's display name is `Hadman Factor`. The current code passes an explicit client ID ending in `.apps.googleusercontent.com`; its Google Cloud project/type and matching Android OAuth client have not been independently verified.
  - `app.json` does not list the `react-native-nitro-google-signin` config plugin. The library docs allow an explicit Web client ID on Android without `google-services.json`; therefore the missing JSON file alone is not established as the cause.
  - Installed library requirements (React Native >= 0.76 and Nitro Modules >= 0.36) are met by the declared project versions (React Native 0.88.1 and Nitro Modules 0.37.2).
- **Probable cause / confidence:** The current sign-in flow deviates from the library's documented cascade and hides the native error. The exact native stage that remains pending is not yet confirmed.
- **Diagnostic limitation:** `adb` is not available in the active command environment, so Android Logcat could not be collected. The existing `drive-log.txt` is not readable as text in the file reader. A diagnostic command attempting to require the library through Node's ESM entrypoint failed with module-resolution error; this command is not evidence that the Android native module itself fails at runtime.
- **Proposed next step (not yet approved for code changes):** Correct the sign-in cascade; preserve the original error code/message; add stage-specific diagnostics and a bounded timeout that returns a useful error rather than leaving the screen busy forever. Then validate with a rebuilt Android app and device-side sign-in test. Verify the Android OAuth client against package ID and the signing certificate SHA-1 used by the installed build.
- **Untouched areas:** No app source, OAuth credentials, Google Cloud settings, user data, backup data, or signing files changed during this diagnosis.
- **Verification still required:** Identify which native call is pending on the user's device; verify OAuth client type/project and SHA-1; rebuild and test on a real Android device.
- **Workspace changes present before diagnosis (preserve):** `.expo/devices.json`, `src/screens/GoogleDriveSettingsScreen.tsx`, `src/services/database.ts`, `src/services/googleDrive.ts` are modified; `RELEASE_READINESS_ROADMAP.md` is untracked. These changes were not made by this diagnosis and must not be overwritten.


## 13. Google Drive Sign-In — Implementation Update (2026-12-15)
- **User approval:** Received for correcting the documented sign-in order, surfacing actual Google errors, and bounding native-operation wait times.
- **Files changed:** `src/services/googleAuth.ts` and the `handleGoogleConnect` error handler in `src/screens/GoogleDriveSettingsScreen.tsx`.
- **Sign-in sequence:** Now follows the installed library README: `checkPlayServices()` → `signIn()` → `createAccount()` when no saved credential is found → `presentExplicitSignIn()` if still needed.
- **Diagnostics:** Preserves library error codes/messages (including `DEVELOPER_ERROR`, `PLAY_SERVICES_NOT_AVAILABLE`, `IN_PROGRESS` where provided), logs stage-specific failures without logging tokens, and displays the actual error in the screen modal.
- **Timeouts:** Added stage-specific limits: Play Services 15s, silent sign-in 30s, interactive account selection 90s, Drive authorization 60s, token retrieval 30s. Since native UI promises cannot be cancelled by JavaScript timeout, an in-flight guard prevents overlapping native dialogs after a timeout; if the native promise remains unresolved, user is told to restart the app before retrying.
- **Validation:** `npx tsc --noEmit` PASS (exit 0). `git diff --check` PASS.
- **Android build:** `gradlew.bat :app:assembleDebug` was attempted and FAILED before app compilation because Gradle could not resolve `com.android.tools.build:gradle:9.2.1` from Google Maven or Maven Central. This is an environment/dependency resolution blocker; it does not establish a source-code compile failure.
- **Device test:** Not performed. `adb` is unavailable in the active environment. No claim of successful Google sign-in on device.
- **Preservation:** Existing user changes in `.expo/devices.json`, `src/screens/GoogleDriveSettingsScreen.tsx`, `src/services/database.ts`, `src/services/googleDrive.ts`, and `RELEASE_READINESS_ROADMAP.md` were preserved. No OAuth Cloud Console settings, package ID, keystore, user records, or backup data changed.
- **Next action:** Resolve the Android Gradle Plugin 9.2.1 dependency availability, build a fresh development APK, install it on the phone, and test the sign-in flow. If it still fails, capture the stage-specific message and device Logcat; then verify the Android OAuth client package name and signing SHA-1 against the APK actually installed.

## 14. Google Drive — Always Show Account Picker (2026-12-15)
- **Issue:** The Google Drive sign-in button could return a single previously authorized account without displaying the device's account picker.
- **Verified cause:** The installed `react-native-nitro-google-signin` source documents Android `signIn()` as Credential Manager for authorized accounts only, while `createAccount()` is the interactive flow that can show all Google accounts on the device. The current `connectGoogleAccount()` called `signIn()` first and only called `createAccount()` when no saved credential was found.
- **User approval:** Approved changing the connection button to open the account picker directly.
- **Implemented:** In `src/services/googleAuth.ts`, removed the initial `signIn()` call from `connectGoogleAccount()`; it now calls `createAccount()` directly after Play Services validation. The explicit sign-in fallback, Drive scope authorization, token retrieval, timeout handling, and error reporting remain intact.
- **Verification:** Changed source read back successfully. `npx tsc --noEmit` passed (exit code 0).
- **Not verified yet:** Actual account picker behavior on the Android device; no device runtime test was available in this operation.
- **Untouched:** Google OAuth client configuration, package/application ID, signing keys, stored Google session, Drive data/backups, and unrelated application files.

## 15. Google Drive Account Picker Timing Diagnostics (2026-12-16)nt Picker Timing Diagnostics (2026-12-16)
- **User-reported clarification:** The intermittent delay occurs at the initial account-picker stage after pressing the Google Drive sign-in button. Once the account list appears and an account is selected, the remaining connection flow completes.
- **User approval:** Approved adding diagnostic timing logs for Play Services validation and the interactive account-picker call, plus the account-picker response type. No sign-in flow or OAuth changes approved.
- **Changed file:** `src/services/googleAuth.ts` only.
- **Diagnostics added:** Start and completion timing for `checkPlayServices()` and `createAccount()`; elapsed time is also included in failures/timeouts for those stages; logs include only the `createAccount` response type. No email, account ID, ID token, access token, refresh token, or other account data is logged.
- **Unchanged:** Sign-in order, account-picker method, fallback behavior, Drive scopes, token handling, screen UI, OAuth configuration, package ID, signing files, local data, and Drive backups.
- **Verification:** Source read-back confirms the diagnostic instrumentation. `npx tsc --noEmit` and `git diff --check` PASS (exit code 0). Real-device account-picker timing test is pending.

## 16. Hadman Factor — Current Workspace Follow-up (2026-12-16)

### TASK-001 — Google Drive multi-account backup test
- **User-confirmed result:** The user signed into Google account A and created a backup, signed out, signed into account B and created another backup successfully. The user confirmed the backups are stored in the Drive belonging to each respective account.
- **Conclusion:** Manual backup destination separation for the two accounts is user-confirmed. Automatic background backup behavior after account switching has not been separately measured and is not claimed as device-verified.
- **Data safety:** No real customer, invoice, payment, image, local database, or Drive backup data was altered by this review.

### TASK-002 — Customer profile image persistence diagnosis
- **Date:** 2026-12-16
- **Status:** Narrow persistence fix implemented; TypeScript and diff checks pass; real-device lifecycle verification pending.
- **Expanded user-approved scope:** All user-selected image assets, not only customer profile photos: customer avatars; payment attachments; invoice seller logo, seal, and signature; company logo, seal, and signature settings. Template seal IDs are not image files and remain unchanged.
- **Files inspected:** `src/components/ImageUpload.tsx`, `src/screens/AccountScreen.tsx`, `App.tsx`, `src/storage/customerStorage.ts`, `src/storage/paymentStorage.ts`, `src/screens/CustomerPayment.tsx`, `src/screens/SettingsScreen.tsx`, `src/screens/InvoiceScreen.tsx`, `src/services/database.ts`.
- **Verified flow:** `ImageUpload` defaults `encodeBase64` to `false` and passes `asset.uri` to `onChange`. `AccountScreen` stores that value as `profilePreview` and includes it as `customerData.avatar`. `App.tsx` passes the customer directly to `saveCustomer`; `customerStorage.saveCustomer` calls `nativeDb.upsert` without image normalization of its own.
- **Root cause:** `NativeDatabaseService.normalizeRecordImages()` only calls `persistImage()` when an image value starts with `data:image/`. It does not call `persistImage()` for a `file://` URI. Although `persistImage()` already contains logic to copy a `file://` source outside `FileSystem.documentDirectory` into permanent app storage, the customer save path does not reach that branch for picker URIs. The customer avatar can therefore retain a temporary picker/cache URI.
- **Implemented fix:** In `NativeDatabaseService.normalizeRecordImages()`, route both `data:image/` and `file://` values through the existing `persistImage()` helper for the image fields already defined per record type: customer `avatar`; invoice `sellerLogo`, `sellerSeal`, `sellerSignature`; payment `attachment`. `persistImage()` copies external picker/cache `file://` URIs into `FileSystem.documentDirectory` and leaves already-permanent paths unchanged. Company settings images (`companyLogo`, `companySeal`, `companySignature`) already call `persistImage()` in `SettingsScreen.handleSave()` and required no change. No UI, schema, or existing record contents were rewritten.
- **Verification performed:** Source read-back confirmed the new `file://` branch in `normalizeRecordImages()`. `npx tsc --noEmit` PASS (exit 0; 10.3 seconds). `git diff --check` PASS (exit 0); Git emitted only LF-to-CRLF working-copy warnings for the modified Markdown/TS files.
- **Runtime verification pending:** On the Android device, select a fresh test image separately for a customer avatar, payment attachment, company logo, company seal, company signature, and invoice seller logo/seal/signature as applicable. Save, close/reopen the app, verify each image remains visible, and optionally remove only the original gallery copy to confirm the app-owned copy persists. Do not delete/overwrite real customer or financial records; use test records only.
- **Backup/restore verification:** After the local persistence test, use only an isolated test dataset for Backup/Restore. Existing real Drive backups and database records were not touched.
- **Git state before implementation:** Only `.hadex/PROJECT_TRACKER.md` and `RELEASE_READINESS_ROADMAP.md` were modified by the prior documentation updates; no pre-existing application-code changes were present. `src/services/database.ts` is now the sole application source file changed in this task.
- **Data safety:** No existing customer, invoice, payment, settings, image file, local database, or Drive backup was deleted or overwritten by this code edit.

### TASK-002 — User runtime result (2026-12-16)
- **User-confirmed:** The user reported that after deleting the tested image's original copy from the phone, the image remained visible in Hadman Factor.
- **Conclusion:** Gallery-source deletion did not break the tested image's app-owned copy. This is a successful user-reported runtime check for the image tested; it does not independently verify every image category (customer avatar, payment attachment, company logo/seal/signature, and invoice seller logo/seal/signature).
- **Remaining verification:** If release-level evidence is required, repeat the same lifecycle test with isolated test images for each image category. Do not delete any real business images or records.

### TASK-003 — Zero formatting diagnosis (2026-12-16)
- **Status:** Implemented after explicit user approval on 2026-12-16; static and focused formatter tests passed. Real-device/UI verification remains pending.
- **Confirmed root cause in `src/utils/numberUtils.ts`:** `formatNumber` begins with `if (!num) return "";`, so numeric `0` is treated as empty and returned as a blank string. String `"0"` is truthy and follows the numeric formatting path, producing Persian zero.
- **Additional confirmed duplicate:** `src/screens/InvoicePreview.tsx` contains a separate local `formatNumber` with the same falsy guard, so changing only the shared utility would leave zero values blank in invoice preview.
- **Additional zero-suppressing guards:** `src/components/InvoiceComponent.tsx` and `src/components/ProformaComponent.tsx` use `it.unitPrice` truthiness checks, which treat numeric zero as missing and show a dash. These components are rendered by `src/screens/CustomerLedger.tsx`.
- **Shared consumers inspected:** `InvoiceItemsList`, `InvoiceScreen`, `PaymentComponent`, `InvoiceComponent`, `ProformaComponent`, `CustomerFullStatement`, and `InvoicePreview`. `CustomerFullStatement` already has `formatCellNumber()` and an explicit zero balance branch; its date-filter behavior remains outside scope and must not be changed.
- **Intentional behavior left untouched in diagnosis:** `CustomerPayment` clears a zero payment amount and rejects amounts less than or equal to zero; this is payment validation, not a display-only formatting defect.
- **Legacy references:** Search found no source import/reference to the legacy file names `boilerplateFiles` or `invoicePrinter`; no edits are proposed there.
- **Baseline verification:** `npx tsc --noEmit` passed (exit 0, 11.7 seconds). `package.json` has no test script or dedicated unit-test framework.
- **Git state observed before any TASK-003 source change:** `.expo/devices.json`, `.hadex/PROJECT_TRACKER.md`, `.hadex/memory/PROJECT_MEMORY.md`, `RELEASE_READINESS_ROADMAP.md`, and `src/services/database.ts` were already modified. No TASK-003 target source file appeared in `git status --short`; preserve all existing changes.
- **Implemented scope:** (1) `src/utils/numberUtils.ts` now treats only `null`, `undefined`, and empty string as empty, so numeric `0` formats as Persian zero; (2) `src/screens/InvoicePreview.tsx` imports the shared formatter and its duplicate local formatter was removed; (3) `src/components/InvoiceComponent.tsx` and `src/components/ProformaComponent.tsx` now distinguish a numeric unit price of zero from missing/null/empty values.
- **Verification:** `npx tsc --noEmit` passed (exit 0, 11.1 seconds); `git diff --check` passed; a focused Node test transpiled and executed the actual `numberUtils.ts` source and passed 9 cases: numeric zero, string zero, empty string, null, undefined, negative number, decimal, Persian-digit input, and large number.
- **Runtime status:** No APK/build was created and no physical-device UI test has been performed yet. User should verify zero values in invoice entry, invoice preview, customer ledger invoice/proforma rows, and any relevant payment display before marking runtime verification complete.
- **Scope preserved:** Payment validation, quantity-zero calculations (TASK-004), CustomerFullStatement date filtering, existing data, database schema, and unrelated UI/formatting were not changed.

## 17. ثبت مشتری جدید هنگام ذخیره فاکتور (2026-12-16)
- **شناسه:** FEATURE-INV-NEW-CUSTOMER
- **وضعیت:** پیاده‌سازی انجام شد؛ TypeScript و diff-check موفق؛ تست واقعی روی گوشی باقی است.
- **درخواست کاربر:** وقتی در صفحه صدور فاکتور گزینه «مشتری جدید» فعال است و نام خریدار وارد شده، با زدن دکمه سبز ذخیره ابتدا تأیید گرفته شود؛ با «ثبت» مشتری در فهرست مشتری‌ها ثبت و فاکتور نیز به همان مشتری متصل و ذخیره شود؛ با «انصراف» هیچ‌کدام ذخیره نشوند.
- **تشخیص قبل از تغییر:** InvoiceScreen.tsx برای مشتری بدون انتخاب، شناسه موقت manual-... می‌ساخت و فقط فاکتور را ذخیره می‌کرد؛ مشتری جدید در جدول مشتری‌ها ثبت نمی‌شد.
- **فایل‌های تغییرکرده:** src/screens/InvoiceScreen.tsx و App.tsx.
- **شرح پیاده‌سازی:**
  1. با ذخیره فاکتور جدید در حالت مشتری جدید، اگر نام مشتری تکراری نباشد، Alert دوگزینه‌ای «ثبت» و «انصراف» نمایش داده می‌شود.
  2. «انصراف» فقط پنجره را می‌بندد و هیچ ذخیره‌ای انجام نمی‌دهد.
  3. «ثبت» کد مشتری را با getNextCustomerCode() می‌گیرد و مشتری را با نام، آدرس، تلفن و کد اقتصادی واردشده از مسیر callback جدید onCustomerSaved در App ثبت می‌کند.
  4. پس از ثبت موفق مشتری، شماره فاکتور برای کد همان مشتری محاسبه می‌شود و شناسه واقعی مشتری در فاکتور ذخیره می‌شود.
  5. اگر نامی مشابه مشتری موجود باشد، از ثبت مشتری تکراری جلوگیری و پیام انتخاب مشتری موجود نمایش داده می‌شود.
  6. اگر مشتری ذخیره شود ولی ذخیره فاکتور شکست بخورد، مشتری حذف نمی‌شود؛ در فرم همان مشتری انتخاب می‌شود تا کاربر بتواند ذخیره فاکتور را دوباره امتحان کند.
  7. ویرایش فاکتورهای موجود و مسیر ذخیره فاکتور با مشتری انتخاب‌شده، مشمول پنجره جدید نمی‌شوند.
- **تست‌ها:** npx tsc --noEmit موفق؛ git diff --check موفق. هشدارهای LF-to-CRLF ویندوز، خطای diff نیستند.
- **تست دستگاه:** هنوز انجام نشده؛ باید حالت مشتری جدید، تأیید، انصراف، مشتری تکراری و نمایش مشتری ثبت‌شده در فهرست بررسی شود.
- **محدودیت:** ذخیره مشتری و فاکتور دو عملیات جدا هستند و تراکنش اتمیک مشترک ندارند؛ در صورت شکست ذخیره فاکتور پس از ثبت مشتری، مشتری باقی می‌ماند و با تلاش مجدد فاکتور به همان مشتری وصل می‌شود.
- **حفاظت داده:** هیچ رکورد واقعی، فاکتور، پرداخت، تصویر، دیتابیس یا Backup موجودی در این تغییر دستکاری نشد.
- **وضعیت Git قبل از این کار:** تغییرات قبلی کاربر در فایل‌های .expo/devices.json، .hadex/PROJECT_TRACKER.md، .hadex/memory/PROJECT_MEMORY.md، RELEASE_READINESS_ROADMAP.md و سورس‌های قبلی حفظ شدند؛ reset/clean/checkout/commit/push انجام نشد.
- **هشدارهای توسعه Hadex:** فایل هشدار خارج از محدوده workspace فعال است و با read_file قابل دسترسی نبود؛ وضعیت هشدارها قابل بررسی نشد.

## 18. بررسی عمیق قفل شدن Google Sign-In (2026-12-16)
- **وضعیت:** بررسی کد و پیکربندی انجام شد؛ علت نهایی روی دستگاه هنوز به دلیل نبود اتصال ADB اثبات نشده است. هیچ فایل برنامه‌ای در این بررسی تغییر نکرد.
- **رفتار جدید گزارش‌شده:** هنگام انتخاب حساب، کل صفحه برنامه پاسخ‌گو نمی‌ماند و هیچ پنجره انتخاب حسابی برای کاربر قابل مشاهده نیست.
- **لاگ دستگاه:** `checkPlayServices()` در 82ms کامل شده است. مرحله `createAccount()` شروع شده و پس از 2570ms، `AppState` به `background` تغییر کرده؛ در لاگ ارسالی هیچ resolve/reject یا timeout ثبت نشده است.
- **یافته قطعی در کد کتابخانه نصب‌شده 2.3.1:** `GoogleSignInController.createAccount()` فقط Credential Manager را اجرا نمی‌کند؛ پس از دریافت Credential، `getGoogleCredential()`، تابع `enrichWithServerAuthCode()` را اجرا می‌کند. چون برنامه در `configure()` مقدار `scopes: [DRIVE_FILE_SCOPE]` را می‌فرستد، این تابع بلافاصله `GoogleSignInAuthorizationHelper.authorize()` را نیز فراخوانی می‌کند. بنابراین مرحله جاوااسکریپت با عنوان «انتخاب حساب گوگل» دو عملیات Native مجزا (انتخاب Credential و مجوز Drive) را در یک Promise پنهان کرده است.
- **یافته قطعی در کد Native:** `GoogleSignInAuthorizationHelper.authorize()` ممکن است برای مجوزهای نیازمند رضایت، یک PendingIntent را با `startIntentSenderForResult` اجرا کند و تا دریافت `onActivityResult` معلق بماند. اگر callback برنگردد، Promise بیرونی نیز resolve نمی‌شود. این مسیر یک مظنون مهم است، اما هنوز ثابت نشده که در گوشی کاربر همان مسیر اجرا می‌شود.
- **تفسیر لاگ:** تغییر AppState به `background` با رفتن Activity/رابط سیستمی Credential Manager یا مجوزدهی سازگار است؛ به‌تنهایی ثابت نمی‌کند کدام UI باز شده یا چرا دیده نمی‌شود. چون فقط دکمه اتصال در React غیرفعال می‌شود ولی کاربر می‌گوید تمام دکمه‌ها پاسخ نمی‌دهند، مشکل احتمالاً فراتر از state محلی `googleBusy` است و باید چرخه Activity/Native و پاسخ UI سیستم بررسی شود.
- **پیکربندی بررسی‌شده:** package ID در `app.json` و Gradle هر دو `ir.hadonix.hadmanfactor` هستند؛ `MainActivity` از `ReactActivity` استاندارد Expo استفاده می‌کند و override غیرمعمولی برای `onActivityResult` ندارد؛ کتابخانه به‌صورت autolink در Gradle پیکربندی شده است. کد صریحاً Web client ID را می‌فرستد، پس نبود Google Services JSON به‌تنهایی علت اثبات‌شده نیست.
- **نسخه‌ها:** `react-native-nitro-google-signin@2.3.1`، React Native 0.88.1 و Nitro Modules ^0.37.2 در پروژه اعلام شده‌اند؛ نیازمندی اعلام‌شده کتابخانه (RN >=0.76 و Nitro >=0.36) برآورده می‌شود. `npx expo install --check` هشت ناسازگاری/نسخه قدیمی را گزارش کرد: @expo/metro-runtime، expo، expo-dev-client، expo-file-system، expo-sharing، expo-sqlite، expo-status-bar و react-native. این موارد باید در برنامه نگهداری بررسی شوند، اما هنوز علت مستقیم هنگ Google Sign-In محسوب نمی‌شوند.
- **تست‌ها:** `npx tsc --noEmit` موفق (exit 0). `git diff --check` موفق (exit 0؛ فقط هشدارهای تبدیل LF/CRLF). `npx expo install --check` با exit 1 و فهرست 8 نسخه مورد انتظار متفاوت پایان یافت.
- **محدودیت تست Native:** ADB از مسیر SDK موجود اجرا شد، اما `adb devices` هیچ دستگاه متصلی نشان نداد. تلاش برای `gradlew.bat :app:dependencies --configuration debugRuntimeClasspath` قبل از resolve وابستگی‌های برنامه متوقف شد، چون `com.android.tools.build:gradle:9.2.1` از Google Maven/Maven Central پیدا نشد. در نتیجه Logcat و بررسی runtime Native هنوز ممکن نیست.
- **Git state:** پیش از این بررسی، تغییرات موجود در .expo/devices.json، .hadex/PROJECT_TRACKER.md، .hadex/memory/PROJECT_MEMORY.md، App.tsx، RELEASE_READINESS_ROADMAP.md، InvoiceComponent.tsx، ProformaComponent.tsx، InvoicePreview.tsx، InvoiceScreen.tsx، database.ts، googleAuth.ts و numberUtils.ts وجود داشتند. همه حفظ شدند؛ reset/clean/checkout یا تغییر سورس انجام نشد.
- **گام تشخیصی پیشنهادی، هنوز اجرا نشده:** جداسازی درخواست انتخاب حساب از مجوز Drive تا هرکدام Promise و لاگ مستقل داشته باشند؛ سپس ثبت Native Logcat در زمان وقوع هنگ. این کار پیش از هر اصلاح باید با تأیید کاربر انجام شود.
- **یافته جانبی در Google Drive (مستقل از هنگ انتخاب حساب):** تابع `createDriveBackup(snapshot, expectedAccountId)` شناسه حساب مورد انتظار را به `ensureAppFolder()`، `findBackupToUpdate()` و فراخوانی‌های `authorizedFetch()` منتقل نمی‌کند؛ در نتیجه guard تغییر حساب در این مسیر عملاً فعال نیست. این نقص می‌تواند هنگام تغییر حساب در میانه عملیات، کنترل مقصد بکاپ را تضعیف کند. هنوز اصلاح نشده و خارج از علت اثبات‌نشده هنگ انتخاب حساب است.

## 19. TASK-004 — اصلاح محاسبه تعداد صفر در ردیف فاکتور (2026-12-17)
- **وضعیت:** اصلاح کد انجام شد؛ TypeScript و diff-check موفق؛ تست UI روی گوشی باقی است.
- **تشخیص:** در `src/screens/InvoiceScreen.tsx` هم جمع کل و هم جمع هر ردیف از `parseNumber(row.quantity) || 1` استفاده می‌کردند؛ مقدار صفر به‌علت falsy بودن به ۱ تبدیل می‌شد.
- **تأیید کاربر:** اصلاح محدود با حفظ رفتار تعداد خالی تأیید شد.
- **تغییر:** فقط در همان فایل، هر دو محاسبه به شرط صریح `row.quantity === "" ? 1 : parseNumber(row.quantity)` تغییر کرد. بنابراین فیلد خالی همچنان رفتار قبلی (معادل ۱) دارد و صفر صریح به‌عنوان صفر محاسبه می‌شود.
- **فایل برنامه تغییرکرده:** `src/screens/InvoiceScreen.tsx` فقط.
- **تأیید پس از تغییر:** readback هر دو محل اصلاح‌شده را تأیید کرد.
- **تست‌ها:** `npx tsc --noEmit` موفق؛ `git diff --check` موفق. فقط هشدار عادی LF-to-CRLF ویندوز گزارش شد.
- **تست دستگاه:** هنوز انجام نشده؛ باید صفر و مقدار خالی در فرم و پیش‌نمایش فاکتور بررسی شوند.
- **حفاظت داده:** هیچ داده، فاکتور، مشتری، پرداخت، تصویر، دیتابیس یا Backup تغییر داده نشد؛ build/APK جدید نیز ساخته نشد.
- **محدوده دست‌نخورده:** ورودی تعداد، اعتبارسنجی، اعشار/منفی، قیمت واحد، مالیات، تخفیف و سایر صفحات تغییر نکردند.
- **هشدارهای توسعه Hadex:** فایل هشدار خارج از محدوده workspace فعال بود و قابل خواندن نشد؛ وضعیت هشدارها قابل بررسی نبود.
## 20. TASK-008 — Icon and Splash assessment (2026-12-18)
- **Assessment status:** Initial static and visual assessment completed; no application files modified. TASK-008 remains open pending confirmation of the canonical brand asset and approval of the proposed configuration changes.
- **Verified current Expo configuration (app.json):**
  - expo.icon points to ./assets/icon.png.
  - expo.android.adaptiveIcon.foregroundImage also points to ./assets/icon.png, with white background.
  - expo.splash defines only resizeMode: contain and white backgroundColor; it does not define a splash image.
  - npx expo config --type public completed successfully (exit code 0) and reproduced these values.
- **Verified visual assets:**
  - assets/icon.png is a full square/rounded-square Hadman Factor brand image containing calculator/invoice artwork and the “Hadman Factor” wordmark.
  - assets/Icon/icon.png is a visually different receipt-and-currency symbol without the wordmark. Git reports this file as modified before this assessment; treat it as user work and do not overwrite or rename it.
  - android/app/src/main/res/drawable-nodpi/ic_launcher_foreground.png visually matches the current assets/icon.png artwork. The native adaptive-icon XML references this foreground and the white launcher background.
  - android/app/src/main/res/drawable-mdpi/splashscreen_logo.png is a generic grid/target placeholder, not the Hadman Factor brand artwork. android/app/src/main/res/values/styles.xml sets the splash window background to @drawable/splashscreen_logo.
- **Current Git state observed (2026-12-18):** .expo/devices.json, RELEASE_READINESS_ROADMAP.md, and assets/Icon/icon.png are modified. Preserve these pre-existing user changes. No app source, app.json, or Android resource file was changed during this assessment.
- **Confirmed gaps:**
  1. The Expo config has no branded splash image, while the checked native splash resource is a generic placeholder.
  2. The same full artwork image is used as both the main app icon and adaptive foreground. It is not a purpose-prepared transparent foreground asset; final adaptive-mask appearance has not been validated on-device.
  3. Two different icon candidates exist, and the modified alternate asset may represent an in-progress user choice. The canonical icon cannot be inferred safely.
- **Proposed work (not approved or executed):**
  1. Confirm which existing image is the approved primary brand/icon source: assets/icon.png or the modified assets/Icon/icon.png.
  2. Based on that choice, prepare/use an Android adaptive foreground that respects transparency and safe-area/mask constraints, without replacing the user's modified source asset.
  3. Add a branded splash image to app.json using an approved existing asset or a separately approved image; retain the white background unless the user chooses otherwise.
  4. Validate resolved Expo config and inspect generated/native resources. Device launcher and splash appearance still require the user's GitHub Actions build and real-device test.
- **Untouched:** No image assets, app.json, Android resources, user data, signing configuration, workflow, or Git state were changed.
- **Next decision:** User confirmation of the canonical icon asset is required before editing the app configuration or generating/deriving any new brand artwork.

## 21. TASK-008 — Implementation: official dollar icon and branded splash (2026-12-18)
- **User-confirmed decision:** The official Hadman Factor icon is the user's dollar/receipt artwork at `assets/Icon/icon.png`. Do not replace or overwrite this source image.
- **Verified source dimensions:** `assets/Icon/icon.png` is 1312×1199. A square app icon asset is required, so a derived 1024×1024 version was created with the source centered on a white square canvas.
- **Files changed in this implementation:** `app.json`; new `assets/icon-square.png`; and `android/app/src/main/res/drawable-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splashscreen_logo.png`.
- **Configuration:** `expo.icon` now points to `./assets/icon-square.png`; `expo.splash.image` points to the same branded square asset, with `resizeMode: contain` and white background; `expo.android.adaptiveIcon.foregroundImage` points to the existing `./assets/icon-foreground.png` and retains white background.
- **Native Splash:** All five density-specific `splashscreen_logo.png` resources were regenerated from the derived square artwork at 288, 432, 576, 864, and 1152 pixels.
- **Verification:** `npx expo config --type public --json` succeeded (exit 0) and returned the expected icon, splash, and adaptive foreground paths. Python/Pillow confirmed the derived icon is 1024×1024 RGB, the adaptive foreground is 1024×1024 RGBA, and all five splash PNGs have the intended dimensions and RGB format. `git diff --check` succeeded (exit 0; only normal Windows LF/CRLF warnings).
- **Preserved user work:** `assets/Icon/icon.png`, `assets/icon.png`, `assets/icon-foreground.png`, and the previously modified Android mipmap launcher icons were not overwritten in this step. Existing modifications in `.expo/devices.json`, tracker, memory, roadmap, and other project files were preserved.
- **Untouched:** Application screens/business logic, database/data, Google sign-in/Drive code, signing credentials/configuration, GitHub workflows, and user data. No local APK/AAB build, commit, push, reset, clean, or checkout was performed.
- **Remaining verification:** Install a GitHub Actions build on a real device and inspect launcher icon cropping, adaptive mask appearance, and splash screen on startup. Thus TASK-008 is implementation-complete and technically config-verified, but not device-accepted yet.
- **Next roadmap item:** TASK-009 — Android permissions and OS backup policy audit.

## 23. TASK-011 — Test execution update (2026-12-18)
- **Verified current project identity:** Active workspace is E:\\ and the selected project is E:\\hadex\\hadman factor. The tracker header still identifies the historical path E:\\hadex\\hadi factor native; preserve prior history and reconcile the header in a separate documentation-only update.
- **Test command:** `npm test -- --ci`; working directory: current project root.
- **Result before new tests:** PASS — 1 suite, 8 tests.
- **New test file:** `src/utils/__tests__/migrationValidation.test.ts`; covers absent legacy data, valid records, empty/corrupt/non-array input, invalid and duplicate IDs, invoice items shape, and current-vs-legacy payment precedence.
- **Result after new tests:** PASS — 2 suites, 19 tests, 0 failures.
- **Static validation:** `npx tsc --noEmit` PASS (exit 0).
- **Financial calculation coverage gap:** grandTotal, discountAmount, taxableBase, taxAmount, and finalTotal are currently inline derived values in `src/screens/InvoiceScreen.tsx`; there is no isolated production calculation function to test directly. A proper test seam would require extracting the existing calculations into a pure utility without changing behavior. No such application-code refactor has been performed; prepare a narrow proposal before doing so.
- **Confirmed Google Drive account-guard gap (revalidated in current source):** `createDriveBackup(snapshot, expectedAccountId)` calls `ensureAppFolder()` and `findBackupToUpdate(folderId)` without the expected account ID, and its PATCH/POST upload calls omit the ID too. The helpers support the parameter, but the backup call chain does not propagate it. This is a confirmed code-path defect/risk; no live Drive operation or code fix was attempted.
- **Scope:** Only the new automated test file was added. No application logic, user data, database, images, Drive backups, signing configuration, build artifacts, Git history, commit, or push was changed.

## 22. TASK-011 — Numeric test scope correction (2026-12-18)
- **User-confirmed correction:** Hadman Factor does not require decimal-number support. Decimal values are outside the application's required input/test scope; earlier wording that included decimals is superseded.
- **Changed test file:** `src/utils/__tests__/numberUtils.test.ts`; removed the two decimal-parsing TODO cases and the decimal-formatting test. Kept coverage for zero, negative integers, Persian digits, grouping separators, invalid input, and integer formatting.
- **Verification:** `npm test -- --ci` PASS; 1 suite passed, 8 tests passed, 0 TODO, 0 failures.
- **Application logic:** Untouched. `parseInt` is not treated as a defect for the integer-only requirement.
- **Other changes:** `RELEASE_READINESS_ROADMAP.md` and `.hadex/memory/PROJECT_MEMORY.md` updated to reflect the latest user decision. No APK/AAB build, commit, or push was performed.

## 24. TASK-011 — Invoice calculation extraction and tests (2026-12-18)
- **User approval:** Explicit approval received to extract existing invoice calculations into a pure utility for direct testing, preserving behavior.
- **Production files changed:** `src/utils/invoiceCalculations.ts` (new pure calculation function and types); `src/screens/InvoiceScreen.tsx` (imports the utility and consumes its returned totals instead of inline formulas).
- **Test file added:** `src/utils/__tests__/invoiceCalculations.test.ts`; 9 cases cover row multiplication, empty quantity defaulting to one, explicit zero quantity, discount-before-tax, tax rounding, non-negative taxable base, clamping negative discount/tax inputs, Persian digits, and empty rows.
- **Behavior preservation:** Retained the original formulas and exact empty-quantity condition (`quantity === ""`); no decimal support was added. Inputs continue to use existing `parseNumber`.
- **Test type fix:** Added explicit `@jest/globals` imports to the new calculation tests and migration tests. Existing numeric test already had explicit imports.
- **Verification:** `npm test -- --ci` PASS — 3 suites, 28 tests, 0 failures. `npx tsc --noEmit` PASS — exit 0 after the explicit Jest imports.
- **No APK/AAB build, commit, push, database/data changes, external Google Drive calls, or signing changes.**
- **Remaining TASK-011 coverage:** Save/restore, customer-invoice-payment relationships, full SQLite integration, image persistence, and Google Drive account-switch protection still require dedicated tests.

## TASK-011 — Storage wrapper and relationship tests (2026-12-18)

- **Verified test run:** `npm test -- --ci && npx tsc --noEmit` completed with exit code 0.
- **Results:** 4 Jest suites passed; 35 tests passed; TypeScript check passed.
- **New test file:** `src/utils/__tests__/storage.test.ts`.
- **Coverage added:** customer list save/restore and add; invoice save/restore; payment save/restore; payment image-attachment persistence; matching customer IDs retained across related invoice and payment records.
- **Implementation scope:** Tests mock the database adapter and Expo file-system boundary. They verify storage-layer delegation and record shape; they do not yet prove on-device SQLite durability, actual foreign-key enforcement, process-restart recovery, or real file-system persistence.
- **Failed intermediate verification preserved:** The first combined run had all 35 Jest tests passing but TypeScript failed because Jest globals were not explicitly imported; after importing from `@jest/globals`, TypeScript reported one mock typing issue; after correcting the mock, the final combined command passed.
- **No application behavior changes:** Only the new test file was added and refined in this checkpoint. Existing user modifications remain untouched. No APK/AAB build, commit, or push was performed.
- **Next:** Add tests around the actual SQLite adapter using a supported isolated test database or extracted pure persistence logic, then cover snapshot restore rollback and image URI recovery without touching user data.

## TASK-011 — SQLite and restore diagnosis (2026-12-18)

- Re-ran the existing suite after removing an unsuccessful experimental test file: **4 suites / 35 tests passed**; `npx tsc --noEmit` also exited successfully.
- Inspected `src/services/database.ts`: SQLite initialization enables foreign keys; `invoice_items.invoice_id` references `invoices.id` with `ON DELETE CASCADE`. Customer references in invoices and payments are stored as columns/indexes but are not declared foreign keys. Whether this is a defect depends on the intended customer-deletion/history policy; do not change without confirmation.
- Snapshot restore validates schema version, arrays, settings types, and record ID primitive types before database access; it refuses backups with no recoverable content. However, the current validator accepts empty-string IDs and does not validate `nextCustomerCode` as a valid integer string. These are candidate validation gaps; no production fix made.
- The restore process captures a previous snapshot and settings, applies the database snapshot in a SQLite transaction, and attempts rollback if settings restoration fails. This flow has not yet been integration-tested against a real SQLite engine.
- Local test dependencies include `expo-sqlite` only; no `sql.js`, `sqlite3`, or `better-sqlite3` package is installed. A first attempt to add a direct unit test around the database singleton failed because the singleton import was undefined in the Jest test environment; the experimental test file was removed. It is not counted in the suite.
- **No application logic was modified.** No dependency installed, no APK/AAB build, commit, or push.
- Next: decide whether to add a supported in-memory SQLite test adapter or run an on-device Expo SQLite test harness; also obtain approval before tightening restore validation or changing customer-reference deletion behavior.

## TASK-011 — SQLite integration adapter and restore rollback verification (2026-12-18)

- **Approved scope:** Prepare a test-only SQLite environment and verify migration, foreign-key cascade, transaction rollback, and restore rollback without changing application behavior.
- **Verified environment:** Local Node.js is v24.22.1 and its built-in `node:sqlite` module successfully opened an in-memory SQLite database. The existing GitHub Actions workflow uses Node.js 22; no additional package was installed and the workflow was not changed in this checkpoint.
- **Test-only files added:**
  - `src/utils/__tests__/expoSqliteTestAdapter.ts`: in-memory SQLite-backed adapter for the subset of the Expo SQLite API used by `NativeDatabaseService`, plus controlled AsyncStorage behavior for failure injection.
  - `src/utils/__tests__/node-sqlite.d.ts`: minimal local TypeScript declarations for Node's built-in `node:sqlite`; no `@types/node` dependency added.
  - `src/utils/__tests__/databaseSqlite.integration.test.ts`: integration coverage against the actual SQLite engine through the test adapter.
- **Covered behavior:** legacy AsyncStorage data migration into SQLite; foreign-key pragma enabled; deleting an invoice cascades to its invoice items; a forced invoice-item insert failure rolls back the parent invoice write; and a forced settings-write failure during cloud restore restores the prior SQLite records and settings.
- **Resolver finding:** Jest's default extension order selected the sibling `database.js` mock instead of `database.ts` for an extensionless test import. The integration test now explicitly loads `database.ts`. Expo Metro's active default `sourceExts` were inspected and confirmed to order `ts`/ `tsx` before `js`, so this Jest-only resolution issue does not establish a production Metro resolution defect.
- **Verification:** `npm test -- --ci && npx tsc --noEmit` — PASS; 5 suites, 36 tests passed; TypeScript exited 0.
- **Failed attempts preserved:** Initial test runs resolved the old JavaScript mock and returned an undefined `nativeDb`; the first type-check also found missing local declarations for `node:sqlite` and an overly narrow test fixture. The test import and declarations/fixture were corrected; the final combined run passed.
- **Limitations:** The adapter executes SQL and transaction behavior on a real Node SQLite engine, but does not execute Expo's native bridge. Device-side verification with the Expo native SQLite module remains open. This test does not yet verify actual device file persistence or the Google Drive account-switch guard.
- **Untouched:** No production application logic, dependency versions, package scripts, GitHub workflow, database/user data, image files, signing material, APK/AAB, Git commit, or push was changed in this checkpoint.

## TASK-011 — Image persistence assessment (2026-12-18)

- **Scope:** Read-only inspection of image selection, storage, and retrieval paths; no image files or application logic changed.
- **Shared selection UI:** `src/components/ImageUpload.tsx` is used by AccountScreen, CustomerPayment, and SettingsScreen. It uses Expo ImagePicker. Unless `encodeBase64` is enabled, it passes the picker cache URI to the caller. CustomerPayment explicitly enables Base64; the account and settings controls use the default URI path.
- **Customer avatar path:** AccountScreen passes the selected avatar to App's `saveCustomer`, which delegates to `customerStorage` and then `nativeDb.upsert`; database image normalization processes the customer `avatar` field.
- **Payment attachment path:** CustomerPayment uses `encodeBase64`; `paymentStorage.persistAttachment` writes data-URI content to `FileSystem.documentDirectory` before `nativeDb.upsert`. The database normalizer recognizes the app-owned URI and does not copy it a second time. This helper duplicates some Base64-write behavior already present in `nativeDb.persistImage`.
- **Company settings path:** SettingsScreen calls `nativeDb.persistImage` for company logo, seal, and signature before saving their URIs to AsyncStorage.
- **Invoice image fields:** `nativeDb.normalizeRecordImages` handles invoice `sellerLogo`, `sellerSeal`, and `sellerSignature`; customer `avatar`; and payment `attachment`. `getAll` re-normalizes these fields when records are loaded and updates the stored payload if the URI changes.
- **Confirmed risk / candidate defect:** `nativeDb.persistImage` checks an external `file://` URI with `getInfoAsync`; if the source no longer exists, it returns the original URI unchanged. Consequently a stale ImagePicker cache URI can remain in the database and still fail to render. This is a verified code path; user-visible occurrence and desired failure behavior are not yet device-verified. No production fix made.
- **Current test gap:** Existing storage tests assert that a payment data URI is converted to an app-document URI, but their FileSystem mock does not verify copied file content, file existence, or retrieval of customer/invoice image fields. No restart/device-level image persistence test exists.
- **Pre-edit Git state:** `git status --short` showed only the already-known TASK-011 changes: workflow, tracker/memory/roadmap, package files, InvoiceScreen, test directory, and invoiceCalculations helper. No image-persistence production file was modified during this assessment.
- **Implemented test-only coverage:** added `src/utils/__tests__/imageFileSystemTestAdapter.ts` and `src/utils/__tests__/imagePersistence.test.ts`; strengthened `src/utils/__tests__/storage.test.ts` to assert the exact Base64 payload and encoding passed to FileSystem. Tests cover Base64 writes, copying existing external picker files into app-owned storage, preserving already app-owned URIs, SQLite save/retrieval for customer avatar, invoice logo/seal/signature, and payment attachment, and the current behavior when a picker source file is missing.
- **Verification:** `npm test -- --ci && npx tsc --noEmit` — PASS; 6 suites and 39 tests passed; TypeScript exited 0. `git diff --check` also passed. The focused image/storage run passed 2 suites and 10 tests.
- **Limitations:** File operations are validated through an in-memory test adapter; this does not prove persistence after an actual Android app restart or across device storage cleanup. The stale-source URI behavior is now documented by a test, not fixed.
- **Untouched:** No production application logic, dependencies, app settings, user image files, database contents, signing material, GitHub workflow, APK/AAB, Git commit, or push changed in this image-testing checkpoint.
