import { AppState } from "react-native";
import {
  GoogleOneTapSignIn,
  isCancelledResponse,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
} from "react-native-nitro-google-signin";

export const GOOGLE_WEB_CLIENT_ID =
  "332549133135-a21m2s0vimuda59q9lhhbdn8a9d63doj.apps.googleusercontent.com";
export const DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export type GoogleAccount = {
  id: string;
  email: string | null;
  name: string | null;
  photo: string | null;
};

let configured = false;
let nativeOperationInFlight = false;

function configureGoogleSignIn(): void {
  if (configured) return;
  GoogleOneTapSignIn.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    scopes: [DRIVE_FILE_SCOPE],
    autoSelectOnSignIn: false,
  });
  configured = true;
}

function getErrorMessage(error: unknown): string {
  if (isErrorWithCode(error)) {
    return `${error.code}: ${error.message}`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "خطای ناشناخته از سرویس Google دریافت شد.";
}

/**
 * Bounds a native Google call so the settings screen cannot stay busy forever.
 * Promise.race cannot cancel a native UI operation; keep the lock until the
 * original native promise settles to prevent overlapping sign-in dialogs.
 */
async function runNativeStage<T>(
  stage: string,
  timeoutMs: number,
  operation: () => Promise<T>,
  logTiming = false,
): Promise<T> {
  if (nativeOperationInFlight) {
    throw new Error(
      "درخواست قبلی Google هنوز از طرف سرویس بومی پاسخ نگرفته است. برنامه را کامل ببندید و دوباره باز کنید.",
    );
  }

  nativeOperationInFlight = true;
  const startedAt = Date.now();
  const log = (message: string) => {
    if (logTiming) {
      console.info(`[Google Sign-In] ${stage} ${message} at ${Date.now() - startedAt}ms`);
    }
  };

  log("started; AppState=" + String(AppState.currentState));
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  const subscriptions = logTiming
    ? [
        AppState.addEventListener("change", (state) => {
          log("AppState changed to " + state);
        }),
        AppState.addEventListener("focus", () => {
          log("AppState focus");
        }),
        AppState.addEventListener("blur", () => {
          log("AppState blur");
        }),
      ]
    : [];

  const nativePromise = Promise.resolve().then(operation);

  nativePromise.then(
    () => {
      nativeOperationInFlight = false;
      log(timedOut ? "native promise resolved AFTER timeout" : "native promise resolved");
    },
    (error) => {
      nativeOperationInFlight = false;
      log(
        (timedOut ? "native promise rejected AFTER timeout: " : "native promise rejected: ") +
          getErrorMessage(error),
      );
    },
  );

  try {
    const result = await Promise.race([
      nativePromise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(() => {
          timedOut = true;
          log("JS timeout FIRED; AppState=" + String(AppState.currentState));
          reject(
            new Error(
              `پس از ${Math.round(timeoutMs / 1000)} ثانیه پاسخی از سرویس Google دریافت نشد.`,
            ),
          );
        }, timeoutMs);
      }),
    ]);
    log("completed; response received");
    return result;
  } catch (error) {
    const detail = getErrorMessage(error);
    log("failed: " + detail);
    throw new Error(`${stage}: ${detail}`);
  } finally {
    if (timeout) clearTimeout(timeout);
    subscriptions.forEach((subscription) => subscription.remove());
    log("diagnostic listeners removed");
  }
}

export function getConnectedGoogleAccount(): GoogleAccount | null {
  configureGoogleSignIn();
  return GoogleOneTapSignIn.getCurrentUser()?.user ?? null;
}

export async function connectGoogleAccount(): Promise<GoogleAccount> {
  try {
    configureGoogleSignIn();

    await runNativeStage(
      "بررسی Google Play Services",
      15_000,
      () => GoogleOneTapSignIn.checkPlayServices(),
      true,
    );

    // This button must let the user choose among all Google accounts on the device.
    // Do not call signIn() first: its Android path only considers previously
    // authorized accounts and can silently return one account without showing the picker.
    let response = await runNativeStage(
      "انتخاب حساب گوگل",
      30_000,
      () => GoogleOneTapSignIn.createAccount(),
      true,
    );
    console.info("[Google Sign-In] createAccount response type: " + response.type);

    if (isNoSavedCredentialFoundResponse(response)) {
      response = await runNativeStage(
        "ورود صریح به حساب گوگل",
        90_000,
        () => GoogleOneTapSignIn.presentExplicitSignIn(),
      );
    }

    if (isCancelledResponse(response)) {
      throw new Error("ورود به حساب گوگل توسط کاربر لغو شد.");
    }

    if (!isSuccessResponse(response)) {
      throw new Error(
        `Google پاسخ موفقی برای ورود برنگرداند (وضعیت: ${response.type}).`,
      );
    }

    if (!response.data.user?.id) {
      throw new Error("ورود انجام شد، اما شناسه حساب گوگل دریافت نشد.");
    }

    const hasDriveScope = response.data.scopes.includes(DRIVE_FILE_SCOPE);
    if (!hasDriveScope) {
      const authorization = await runNativeStage(
        "دریافت مجوز Google Drive",
        60_000,
        () => GoogleOneTapSignIn.requestScopes([DRIVE_FILE_SCOPE]),
      );
      if (!authorization.accessToken) {
        throw new Error("مجوز دسترسی به Google Drive دریافت نشد.");
      }
    } else {
      const tokens = await runNativeStage(
        "دریافت توکن Google Drive",
        30_000,
        () => GoogleOneTapSignIn.getTokens(),
      );
      if (!tokens.accessToken) {
        throw new Error("Google توکن دسترسی به Drive را خالی برگرداند.");
      }
    }

    return response.data.user;
  } catch (error) {
    const message = getErrorMessage(error);
    console.error(`[Google Sign-In] Connection failed: ${message}`);
    throw new Error(message);
  }
}

export async function getDriveAccessToken(): Promise<string> {
  configureGoogleSignIn();
  const session = GoogleOneTapSignIn.getCurrentUser();
  if (!session) {
    throw new Error("ابتدا حساب گوگل را متصل کنید.");
  }

  if (!session.scopes.includes(DRIVE_FILE_SCOPE)) {
    const authorization = await GoogleOneTapSignIn.requestScopes([DRIVE_FILE_SCOPE]);
    if (!authorization.accessToken) throw new Error("مجوز Google Drive در دسترس نیست.");
    return authorization.accessToken as string;
  }

  const tokens = await GoogleOneTapSignIn.getTokens();
  if (!tokens.accessToken) throw new Error("Google توکن دسترسی خالی برگرداند.");
  return tokens.accessToken;
}

export async function refreshDriveAccessToken(staleToken: string): Promise<string> {
  configureGoogleSignIn();
  await GoogleOneTapSignIn.clearCachedAccessToken(staleToken);
  return (await GoogleOneTapSignIn.getTokens()).accessToken;
}

export async function disconnectGoogleAccount(): Promise<void> {
  configureGoogleSignIn();
  const session = GoogleOneTapSignIn.getCurrentUser();
  if (session?.user?.id) await GoogleOneTapSignIn.revokeAccess(session.user.id);
  await GoogleOneTapSignIn.signOut();
}