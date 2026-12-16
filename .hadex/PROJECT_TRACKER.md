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
