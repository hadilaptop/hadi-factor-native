import * as SQLite from "expo-sqlite";
import { AppState } from "react-native";
import { getConnectedGoogleAccount } from "./googleAuth";
import { createDriveBackup } from "./googleDrive";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { parseMigrationArray, parsePaymentMigrationArray } from "./migrationValidation";

type EntityTable = "customers" | "invoices" | "payments";

type JsonRecord = {
  id: string | number;
  customerId?: string | number;
  items?: unknown;
};

const DATABASE_NAME = "hadi_factor.db";
const MIGRATION_KEY = "sqlite_initial_import_v1";
const CUSTOMER_KEY = "@hadi_factor_customers";
const NEXT_CUSTOMER_CODE_KEY = "@hadi_factor_next_customer_code";
const INVOICE_KEY = "@hadi_factor_invoices";
const PAYMENT_KEY = "@hadi_factor_payments_v2";
const LEGACY_PAYMENT_KEY = "@hadi_factor_payments";
const AUTO_BACKUP_PENDING_KEY = "@hadman_factor_drive_backup_pending";
const CLOUD_BACKUP_HOLD_KEY = "@hadman_factor_drive_backup_hold";
const AUTO_BACKUP_ENABLED_KEY = "@hadman_factor_drive_auto_backup_enabled";

const accountStorageKey = (base: string, accountId: string) => `${base}:${encodeURIComponent(accountId)}`;
const getCurrentGoogleAccountId = (): string | null => {
  try {
    return getConnectedGoogleAccount()?.id ?? null;
  } catch {
    return null;
  }
};

class NativeDatabaseService {
  private database: SQLite.SQLiteDatabase | null = null;
  private initialization: Promise<SQLite.SQLiteDatabase> | null = null;
  private autoBackupTimer: ReturnType<typeof setTimeout> | null = null;
  private autoBackupRunning = false;
  private autoBackupRequested = false;
  private autoBackupAccountId: string | null = null;

  async getDatabase(): Promise<SQLite.SQLiteDatabase> {
    if (this.database) return this.database;
    if (this.initialization) return this.initialization;

    this.initialization = this.initialize();
    try {
      this.database = await this.initialization;
      return this.database;
    } catch (error) {
      this.initialization = null;
      throw error;
    }
  }

  private async initialize(): Promise<SQLite.SQLiteDatabase> {
    const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY NOT NULL,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY NOT NULL,
        customer_id TEXT,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT NOT NULL,
        invoice_id TEXT NOT NULL,
        item_index INTEGER NOT NULL,
        payload TEXT NOT NULL,
        PRIMARY KEY (invoice_id, id),
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY NOT NULL,
        customer_id TEXT,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
      CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments(customer_id);
      CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
    `);

    await this.importExistingData(db);
    return db;
  }

  private async importExistingData(db: SQLite.SQLiteDatabase): Promise<void> {
    const migration = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_meta WHERE key = ?",
      MIGRATION_KEY,
    );
    if (migration?.value === "done") return;

    const [customersRaw, invoicesRaw, paymentsRaw, legacyPaymentsRaw, nextCode] =
      await AsyncStorage.multiGet([
        CUSTOMER_KEY,
        INVOICE_KEY,
        PAYMENT_KEY,
        LEGACY_PAYMENT_KEY,
        NEXT_CUSTOMER_CODE_KEY,
      ]);

    const customers = parseMigrationArray(customersRaw[1], CUSTOMER_KEY, INVOICE_KEY);
    const invoices = parseMigrationArray(invoicesRaw[1], INVOICE_KEY, INVOICE_KEY);
    // A valid empty v2 array is authoritative. Legacy data is read only
    // when the v2 key is absent (null), never when its contents are invalid.
    const paymentSource = parsePaymentMigrationArray(
      paymentsRaw[1],
      legacyPaymentsRaw[1],
      PAYMENT_KEY,
      LEGACY_PAYMENT_KEY,
      INVOICE_KEY,
    );

    if (nextCode[1] !== null) {
      const parsedNextCode = Number(nextCode[1]);
      if (
        nextCode[1].trim().length === 0 ||
        !Number.isSafeInteger(parsedNextCode) ||
        parsedNextCode < 1001
      ) {
        throw new Error(`مقدار کد بعدی مشتری در «${NEXT_CUSTOMER_CODE_KEY}» معتبر نیست؛ مهاجرت SQLite متوقف شد.`);
      }
    }

    await db.withTransactionAsync(async () => {
      for (const customer of customers) {
        await this.upsertInTransaction(db, "customers", customer);
      }
      for (const invoice of invoices) {
        await this.upsertInTransaction(db, "invoices", invoice);
      }
      for (const payment of paymentSource) {
        await this.upsertInTransaction(db, "payments", payment);
      }

      if (nextCode[1]) {
        await db.runAsync(
          "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
          NEXT_CUSTOMER_CODE_KEY,
          nextCode[1],
        );
      }

      await db.runAsync(
        "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
        MIGRATION_KEY,
        "done",
      );
    });
  }

  async persistImage(image?: string | null): Promise<string | null | undefined> {
    if (!image) return image;
    if (image.startsWith("data:image/")) {
      const match = image.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
      if (!match || !FileSystem.documentDirectory) {
        throw new Error("ذخیره فایل تصویر در حافظه محلی امکان‌پذیر نیست.");
      }

      const mimeSubtype = match[1].toLowerCase().split("+")[0];
      const extension =
        mimeSubtype === "jpeg"
          ? "jpg"
          : mimeSubtype.replace(/[^a-z0-9]/g, "") || "jpg";
      const fileUri = `${FileSystem.documentDirectory}image-${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

      await FileSystem.writeAsStringAsync(fileUri, match[2], {
        encoding: FileSystem.EncodingType.Base64,
      });
      return fileUri;
    }

    // Keep ImagePicker cache images in permanent app storage.
    if (
      image.startsWith("file://") &&
      FileSystem.documentDirectory &&
      !image.startsWith(FileSystem.documentDirectory)
    ) {
      const sourceInfo = await FileSystem.getInfoAsync(image);
      if (!sourceInfo.exists) return image;

      const extension = image.split("?")[0].split(".").pop()?.toLowerCase() ?? "jpg";
      const safeExtension = ["jpg", "jpeg", "png", "webp", "gif", "bmp"].includes(extension)
        ? extension
        : "jpg";
      const destination = `${FileSystem.documentDirectory}image-${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExtension}`;
      await FileSystem.copyAsync({ from: image, to: destination });
      return destination;
    }

    return image;
  }

  private async normalizeRecordImages(
    table: EntityTable,
    record: JsonRecord,
  ): Promise<JsonRecord> {
    const normalized = { ...record } as JsonRecord & Record<string, unknown>;
    const imageFields =
      table === "customers"
        ? ["avatar"]
        : table === "invoices"
          ? ["sellerLogo", "sellerSeal", "sellerSignature"]
          : ["attachment"];

    for (const field of imageFields) {
      const value = normalized[field];
      if (
        typeof value === "string" &&
        (value.startsWith("data:image/") || value.startsWith("file://"))
      ) {
        normalized[field] = await this.persistImage(value);
      }
    }
    return normalized;
  }

  private async upsertInTransaction(
    db: SQLite.SQLiteDatabase,
    table: EntityTable,
    record: JsonRecord,
  ): Promise<void> {
    const normalizedRecord = await this.normalizeRecordImages(table, record);
    const id = String(normalizedRecord.id);
    const now = new Date().toISOString();
    const payload = JSON.stringify(normalizedRecord);

    if (table === "invoices") {
      await db.runAsync(
        "INSERT OR REPLACE INTO invoices (id, customer_id, payload, updated_at) VALUES (?, ?, ?, ?)",
        id,
        normalizedRecord.customerId == null ? null : String(normalizedRecord.customerId),
        payload,
        now,
      );

      await db.runAsync("DELETE FROM invoice_items WHERE invoice_id = ?", id);
      const items = Array.isArray(normalizedRecord.items) ? normalizedRecord.items : [];
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index] as Record<string, unknown>;
        const itemId = item?.id == null ? `${id}-item-${index}` : String(item.id);
        await db.runAsync(
          "INSERT OR REPLACE INTO invoice_items (id, invoice_id, item_index, payload) VALUES (?, ?, ?, ?)",
          itemId,
          id,
          index,
          JSON.stringify(item),
        );
      }
      return;
    }

    if (table === "payments") {
      await db.runAsync(
        "INSERT OR REPLACE INTO payments (id, customer_id, payload, updated_at) VALUES (?, ?, ?, ?)",
        id,
        normalizedRecord.customerId == null ? null : String(normalizedRecord.customerId),
        payload,
        now,
      );
      return;
    }

    await db.runAsync(
      "INSERT OR REPLACE INTO customers (id, payload, updated_at) VALUES (?, ?, ?)",
      id,
      payload,
      now,
    );
  }

  async getAll<T>(table: EntityTable): Promise<T[]> {
    const db = await this.getDatabase();

    // Read only small metadata rows first. A single large payload can exceed
    // Android CursorWindow, even when the query returns only one column.
    const rows = await db.getAllAsync<{ id: string; payload_length: number }>(
      `SELECT id, length(payload) AS payload_length FROM ${table} ORDER BY rowid ASC`,
    );
    const chunkSize = 100_000;
    const records: T[] = [];

    for (const row of rows) {
      let payload = "";
      for (let offset = 1; offset <= row.payload_length; offset += chunkSize) {
        const part = await db.getFirstAsync<{ chunk: string }>(
          `SELECT substr(payload, ?, ?) AS chunk FROM ${table} WHERE id = ?`,
          offset,
          chunkSize,
          row.id,
        );
        if (!part?.chunk) {
          throw new Error(`خواندن اطلاعات رکورد ${row.id} از دیتابیس ناقص بود.`);
        }
        payload += part.chunk;
      }

      const parsed = JSON.parse(payload) as JsonRecord;
      const normalized = await this.normalizeRecordImages(table, parsed);
      if (JSON.stringify(normalized) !== payload) {
        await db.runAsync(
          `UPDATE ${table} SET payload = ? WHERE id = ?`,
          JSON.stringify(normalized),
          row.id,
        );
      }
      records.push(normalized as T);
    }

    return records;
  }

  async upsert(table: EntityTable, record: JsonRecord): Promise<void> {
    const db = await this.getDatabase();
    await db.withTransactionAsync(async () => {
      await this.upsertInTransaction(db, table, record);
    });
    void this.requestCloudBackup();
  }

  async upsertMany(table: EntityTable, records: JsonRecord[]): Promise<void> {
    const db = await this.getDatabase();
    await db.withTransactionAsync(async () => {
      for (const record of records) {
        await this.upsertInTransaction(db, table, record);
      }
    });
    if (records.length) void this.requestCloudBackup();
  }

  async delete(table: EntityTable, id: string | number): Promise<void> {
    const db = await this.getDatabase();
    await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, String(id));
    void this.requestCloudBackup();
  }

  async replaceAll(table: EntityTable, records: JsonRecord[]): Promise<void> {
    const db = await this.getDatabase();
    await db.withTransactionAsync(async () => {
      await db.runAsync(`DELETE FROM ${table}`);
      for (const record of records) {
        await this.upsertInTransaction(db, table, record);
      }
    });
    void this.requestCloudBackup();
  }

  private isGoogleDriveConnected(accountId?: string): boolean {
    const currentId = getCurrentGoogleAccountId();
    return Boolean(currentId && (!accountId || currentId === accountId));
  }

  async initializeCloudBackupSafety(): Promise<void> {
    const account = getConnectedGoogleAccount();
    if (!account?.id) return;

    const enabledKey = accountStorageKey(AUTO_BACKUP_ENABLED_KEY, account.id);
    const holdKey = accountStorageKey(CLOUD_BACKUP_HOLD_KEY, account.id);
    let enabled = await AsyncStorage.getItem(enabledKey).catch(() => null);
    const savedHold = await AsyncStorage.getItem(holdKey).catch(() => null);

    // Safe migration: only a completion marker for this exact Google account
    // can restore its previous approval. The former device-wide flag is ignored.
    if (enabled !== "1" && account.email) {
      const previousCompletion = await AsyncStorage.getItem(
        "cloudOperationCompleted:" + account.email,
      ).catch(() => null);
      if (previousCompletion === "true") {
        await AsyncStorage.setItem(enabledKey, "1");
        enabled = "1";
      }
    }

    if (enabled !== "1") {
      if (savedHold !== "1") await AsyncStorage.setItem(holdKey, "1");
      return;
    }

    if (!this.isGoogleDriveConnected(account.id)) return;
    if (savedHold !== "0") await AsyncStorage.setItem(holdKey, "0");
    await this.retryPendingCloudBackup();
  }

  async setCloudBackupHold(hold: boolean, accountId = getCurrentGoogleAccountId()): Promise<void> {
    if (!accountId) return;
    await AsyncStorage.setItem(
      accountStorageKey(CLOUD_BACKUP_HOLD_KEY, accountId),
      hold ? "1" : "0",
    );
    if (hold && (this.autoBackupAccountId === accountId || !this.autoBackupAccountId)) {
      if (this.autoBackupTimer) clearTimeout(this.autoBackupTimer);
      this.autoBackupTimer = null;
      this.autoBackupRequested = false;
      this.autoBackupAccountId = null;
    }
  }

  async releaseCloudBackupHold(accountId = getCurrentGoogleAccountId()): Promise<void> {
    await this.setCloudBackupHold(false, accountId);
  }

  async isCloudBackupHoldActive(accountId = getCurrentGoogleAccountId()): Promise<boolean> {
    if (!accountId) return true;
    const hold = await AsyncStorage.getItem(
      accountStorageKey(CLOUD_BACKUP_HOLD_KEY, accountId),
    ).catch(() => null);
    return hold !== "0";
  }

  async completeCloudRestore(accountId = getCurrentGoogleAccountId()): Promise<void> {
    if (!accountId || !this.isGoogleDriveConnected(accountId)) {
      throw new Error("حساب Google هنگام تکمیل بازیابی تغییر کرده است.");
    }
    await AsyncStorage.setItem(accountStorageKey(AUTO_BACKUP_ENABLED_KEY, accountId), "1");
    await AsyncStorage.removeItem(accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId));
    await this.setCloudBackupHold(false, accountId);
  }

  async completeCloudBackup(
    uploadedSnapshot: {
      customers: JsonRecord[];
      invoices: JsonRecord[];
      payments: JsonRecord[];
      settings: Record<string, string>;
      nextCustomerCode: string | null;
    },
    accountId = getCurrentGoogleAccountId(),
  ): Promise<void> {
    if (!accountId || !this.isGoogleDriveConnected(accountId)) {
      throw new Error("حساب Google هنگام تکمیل پشتیبان‌گیری تغییر کرده است.");
    }
    const enabledKey = accountStorageKey(AUTO_BACKUP_ENABLED_KEY, accountId);
    await AsyncStorage.setItem(enabledKey, "1");
    await this.setCloudBackupHold(false, accountId);
    const currentSnapshot = await this.exportCloudSnapshot();
    const getContent = (snapshot: typeof currentSnapshot | typeof uploadedSnapshot) =>
      JSON.stringify({
        customers: snapshot.customers,
        invoices: snapshot.invoices,
        payments: snapshot.payments,
        settings: snapshot.settings,
        nextCustomerCode: snapshot.nextCustomerCode,
      });

    if (getContent(currentSnapshot) !== getContent(uploadedSnapshot)) {
      await this.requestCloudBackup();
      return;
    }
    await AsyncStorage.removeItem(accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId));
  }

  async requestCloudBackup(): Promise<void> {
    const accountId = getCurrentGoogleAccountId();
    if (!accountId) return;
    const enabled = await AsyncStorage.getItem(
      accountStorageKey(AUTO_BACKUP_ENABLED_KEY, accountId),
    ).catch(() => null);
    if (enabled !== "1" || !this.isGoogleDriveConnected(accountId)) return;

    const pendingKey = accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId);
    const holdKey = accountStorageKey(CLOUD_BACKUP_HOLD_KEY, accountId);
    await AsyncStorage.setItem(pendingKey, "1").catch(() => undefined);
    const hold = await AsyncStorage.getItem(holdKey).catch(() => null);
    if (hold !== "0" || !this.isGoogleDriveConnected(accountId)) return;

    this.autoBackupRequested = true;
    this.autoBackupAccountId = accountId;
    if (this.autoBackupRunning) return;

    if (this.autoBackupTimer) clearTimeout(this.autoBackupTimer);
    this.autoBackupTimer = setTimeout(() => {
      this.autoBackupTimer = null;
      void this.flushAutomaticBackup(accountId);
    }, 1800);
  }

  async retryPendingCloudBackup(): Promise<void> {
    const accountId = getCurrentGoogleAccountId();
    if (!accountId) return;
    const pending = await AsyncStorage.getItem(
      accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId),
    ).catch(() => null);
    if (pending === "1" && this.isGoogleDriveConnected(accountId)) {
      await this.requestCloudBackup();
    }
  }

  private async flushAutomaticBackup(accountId: string): Promise<void> {
    const hold = await AsyncStorage.getItem(
      accountStorageKey(CLOUD_BACKUP_HOLD_KEY, accountId),
    ).catch(() => null);
    if (
      hold !== "0" ||
      this.autoBackupRunning ||
      !this.isGoogleDriveConnected(accountId)
    ) return;

    this.autoBackupRunning = true;
    try {
      do {
        this.autoBackupRequested = false;
        if (!this.isGoogleDriveConnected(accountId)) break;
        const snapshot = await this.exportCloudSnapshot();
        if (!this.isGoogleDriveConnected(accountId)) break;
        await createDriveBackup(snapshot, accountId);
      } while (
        this.autoBackupRequested &&
        this.autoBackupAccountId === accountId &&
        this.isGoogleDriveConnected(accountId)
      );

      if (this.isGoogleDriveConnected(accountId)) {
        await AsyncStorage.removeItem(
          accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId),
        );
      }
    } catch {
      await AsyncStorage.setItem(
        accountStorageKey(AUTO_BACKUP_PENDING_KEY, accountId),
        "1",
      ).catch(() => undefined);
    } finally {
      this.autoBackupRunning = false;
      const requestedAccountId = this.autoBackupAccountId;
      this.autoBackupAccountId = null;
      if (
        this.autoBackupRequested &&
        requestedAccountId &&
        this.isGoogleDriveConnected(requestedAccountId)
      ) {
        await this.requestCloudBackup();
      }
    }
  }

  async exportCloudSnapshot(): Promise<{
    schemaVersion: 1;
    createdAt: string;
    customers: JsonRecord[];
    invoices: JsonRecord[];
    payments: JsonRecord[];
    settings: Record<string, string>;
    nextCustomerCode: string | null;
  }> {
    const [customers, invoices, payments] = await Promise.all([
      this.getAll<JsonRecord>("customers"),
      this.getAll<JsonRecord>("invoices"),
      this.getAll<JsonRecord>("payments"),
    ]);

    const encodeImageForBackup = async (value: string, label: string): Promise<string> => {
      if (value.startsWith("data:image/")) return value;
      if (!value.startsWith("file://")) {
        if (value.startsWith("content://")) {
          throw new Error("تصویر «" + label + "» در قالب قابل پشتیبان‌گیری نیست؛ لطفاً تصویر را دوباره انتخاب و ذخیره کنید.");
        }
        return value;
      }

      const extension = value.split("?")[0].split(".").pop()?.toLowerCase() ?? "jpg";
      const supportedExtensions = ["jpg", "jpeg", "png", "webp", "gif", "bmp"];
      if (!supportedExtensions.includes(extension)) {
        throw new Error("فرمت تصویر «" + label + "» برای نسخه پشتیبان پشتیبانی نمی‌شود.");
      }

      const info = await FileSystem.getInfoAsync(value);
      if (!info.exists) {
        throw new Error("فایل تصویر «" + label + "» در حافظه گوشی پیدا نشد؛ لطفاً آن را دوباره انتخاب کنید.");
      }

      const subtype = extension === "jpg" ? "jpeg" : extension;
      const base64 = await FileSystem.readAsStringAsync(value, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (!base64) throw new Error("خواندن تصویر «" + label + "» ناموفق بود.");
      return "data:image/" + subtype + ";base64," + base64;
    };

    const encodeImages = async (table: EntityTable, record: JsonRecord): Promise<JsonRecord> => {
      const copy = { ...record } as JsonRecord & Record<string, unknown>;
      const fields = table === "customers"
        ? ["avatar"]
        : table === "invoices"
          ? ["sellerLogo", "sellerSeal", "sellerSignature"]
          : ["attachment"];

      for (const field of fields) {
        const value = copy[field];
        if (typeof value !== "string" || !value) continue;
        copy[field] = await encodeImageForBackup(value, field);
      }
      return copy;
    };

    const [customersWithImages, invoicesWithImages, paymentsWithImages] = await Promise.all([
      Promise.all(customers.map((item) => encodeImages("customers", item))),
      Promise.all(invoices.map((item) => encodeImages("invoices", item))),
      Promise.all(payments.map((item) => encodeImages("payments", item))),
    ]);

    const settingKeys = [
      "invoiceTheme",
      "companyName",
      "companyAddress",
      "companyPhone",
      "companyLandline",
      "companyEconomicCode",
      "companyLogo",
      "companySeal",
      "companySealTemplate",
      "companySignature",
    ];
    const storedSettings = await AsyncStorage.multiGet(settingKeys);
    const settings: Record<string, string> = {};
    for (const [key, value] of storedSettings) {
      if (value == null) continue;
      const isCompanyImage = ["companyLogo", "companySeal", "companySignature"].includes(key);
      settings[key] = isCompanyImage
        ? await encodeImageForBackup(value, key)
        : value;
    }

    return {
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      customers: customersWithImages,
      invoices: invoicesWithImages,
      payments: paymentsWithImages,
      settings,
      nextCustomerCode: await this.getMeta(NEXT_CUSTOMER_CODE_KEY),
    };
  }

  async restoreCloudSnapshot(snapshot: {
    schemaVersion: 1;
    createdAt: string;
    customers: JsonRecord[];
    invoices: JsonRecord[];
    payments: JsonRecord[];
    settings: Record<string, string>;
    nextCustomerCode: string | null;
  }): Promise<void> {
    if (
      snapshot.schemaVersion !== 1 ||
      typeof snapshot.createdAt !== "string" ||
      !Array.isArray(snapshot.customers) ||
      !Array.isArray(snapshot.invoices) ||
      !Array.isArray(snapshot.payments) ||
      !snapshot.settings ||
      typeof snapshot.settings !== "object" ||
      Array.isArray(snapshot.settings) ||
      !Object.values(snapshot.settings).every((value) => typeof value === "string") ||
      !(snapshot.nextCustomerCode === null || typeof snapshot.nextCustomerCode === "string") ||
      ![...snapshot.customers, ...snapshot.invoices, ...snapshot.payments].every(
        (record) =>
          Boolean(record) &&
          typeof record === "object" &&
          (typeof record.id === "string" || typeof record.id === "number"),
      )
    ) throw new Error("ساختار نسخه پشتیبان معتبر نیست.");

    const hasRecoverableContent =
      snapshot.customers.length > 0 ||
      snapshot.invoices.length > 0 ||
      snapshot.payments.length > 0 ||
      Object.entries(snapshot.settings).some(
        ([key, value]) => key !== "invoiceTheme" && value.trim().length > 0,
      );
    if (!hasRecoverableContent) {
      throw new Error("نسخه پشتیبان اطلاعات قابل بازیابی ندارد؛ برای جلوگیری از پاک‌شدن اطلاعات فعلی، بازیابی متوقف شد.");
    }

    const settingKeys = [
      "invoiceTheme",
      "companyName",
      "companyAddress",
      "companyPhone",
      "companyLandline",
      "companyEconomicCode",
      "companyLogo",
      "companySeal",
      "companySealTemplate",
      "companySignature",
    ];
    const db = await this.getDatabase();
    const previousSnapshot = await this.exportCloudSnapshot();
    const previousSettings = await AsyncStorage.multiGet(settingKeys);

    const applyDatabaseSnapshot = async (data: typeof previousSnapshot) => {
      await db.withTransactionAsync(async () => {
        await db.runAsync("DELETE FROM invoices");
        await db.runAsync("DELETE FROM payments");
        await db.runAsync("DELETE FROM customers");
        for (const customer of data.customers) {
          await this.upsertInTransaction(db, "customers", customer);
        }
        for (const invoice of data.invoices) {
          await this.upsertInTransaction(db, "invoices", invoice);
        }
        for (const payment of data.payments) {
          await this.upsertInTransaction(db, "payments", payment);
        }
        if (data.nextCustomerCode) {
          await db.runAsync(
            "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
            NEXT_CUSTOMER_CODE_KEY,
            data.nextCustomerCode,
          );
        } else {
          await db.runAsync("DELETE FROM app_meta WHERE key = ?", NEXT_CUSTOMER_CODE_KEY);
        }
      });
    };

    await applyDatabaseSnapshot(snapshot);
    try {
      await AsyncStorage.multiRemove(settingKeys);
      const settingEntries = await Promise.all(
        Object.entries(snapshot.settings)
          .filter(
            (entry): entry is [string, string] =>
              settingKeys.includes(entry[0]) && typeof entry[1] === "string",
          )
          .map(async ([key, value]): Promise<[string, string]> => [
            key,
            ["companyLogo", "companySeal", "companySignature"].includes(key)
              ? (await this.persistImage(value)) ?? ""
              : value,
          ]),
      );
      if (settingEntries.length) await AsyncStorage.multiSet(settingEntries);
    } catch (restoreError) {
      try {
        await applyDatabaseSnapshot(previousSnapshot);
        await AsyncStorage.multiRemove(settingKeys);
        const rollbackSettings = previousSettings.filter(
          (entry): entry is [string, string] => entry[1] !== null,
        );
        if (rollbackSettings.length) await AsyncStorage.multiSet(rollbackSettings);
      } catch {
        throw new Error("بازیابی تنظیمات کامل نشد و بازگردانی اطلاعات قبلی نیز با خطا روبه‌رو شد. قبل از ادامه، اطلاعات دستگاه را بررسی کنید.");
      }
      throw restoreError;
    }
  }

  async getMeta(key: string): Promise<string | null> {
    const db = await this.getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_meta WHERE key = ?",
      key,
    );
    return row?.value ?? null;
  }

  async setMeta(key: string, value: string): Promise<void> {
    const db = await this.getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
      key,
      value,
    );
    if (key === NEXT_CUSTOMER_CODE_KEY) void this.requestCloudBackup();
  }
}

export const nativeDb = new NativeDatabaseService();

AppState.addEventListener("change", (state) => {
  if (state === "active") {
    void nativeDb.retryPendingCloudBackup();
  }
});