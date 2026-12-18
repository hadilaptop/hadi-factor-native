import { describe, expect, it, jest } from "@jest/globals";
import {
  asyncStorageMock,
  failNextMultiSetWith,
  getRawSqliteDatabase,
} from "./expoSqliteTestAdapter";

jest.mock("expo-sqlite", () => require("./expoSqliteTestAdapter").expoSqliteMock);
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: require("./expoSqliteTestAdapter").asyncStorageMock,
}));
jest.mock("react-native", () => ({
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
}));
jest.mock("../../services/googleAuth", () => ({
  getConnectedGoogleAccount: () => null,
}));
jest.mock("../../services/googleDrive", () => ({
  createDriveBackup: async () => undefined,
}));
jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: null,
  EncodingType: { Base64: "base64" },
}));

const { nativeDb } = jest.requireActual("../../services/database.ts") as typeof import("../../services/database");

describe("NativeDatabaseService SQLite integration", () => {
  it("migrates records, enforces invoice-item cascade, and rolls back failed writes and restores", async () => {
    await asyncStorageMock.multiSet([
      ["@hadi_factor_customers", JSON.stringify([{ id: "c-1", name: "Customer One" }])],
      [
        "@hadi_factor_invoices",
        JSON.stringify([
          {
            id: "i-migrated",
            customerId: "c-1",
            items: [{ id: "item-1", name: "Migrated item" }],
          },
        ]),
      ],
      ["@hadi_factor_payments_v2", JSON.stringify([{ id: "p-1", customerId: "c-1" }])],
      ["@hadi_factor_next_customer_code", "1002"],
    ]);

    await nativeDb.getDatabase();
    const rawDb = getRawSqliteDatabase();

    expect(await nativeDb.getAll<Record<string, unknown>>("customers")).toEqual([
      { id: "c-1", name: "Customer One" },
    ]);
    expect(await nativeDb.getAll<Record<string, unknown>>("payments")).toEqual([
      { id: "p-1", customerId: "c-1" },
    ]);
    expect(await nativeDb.getMeta("@hadi_factor_next_customer_code")).toBe("1002");
    expect(rawDb.prepare("PRAGMA foreign_keys").get()).toMatchObject({ foreign_keys: 1 });
    expect(
      rawDb.prepare("SELECT COUNT(*) AS count FROM invoice_items WHERE invoice_id = ?").get("i-migrated"),
    ).toMatchObject({ count: 1 });

    await nativeDb.delete("invoices", "i-migrated");
    expect(
      rawDb.prepare("SELECT COUNT(*) AS count FROM invoice_items WHERE invoice_id = ?").get("i-migrated"),
    ).toMatchObject({ count: 0 });

    rawDb.exec(`
      CREATE TRIGGER force_invoice_item_failure
      BEFORE INSERT ON invoice_items
      WHEN NEW.invoice_id = 'i-rollback'
      BEGIN
        SELECT RAISE(ABORT, 'forced SQLite integration-test failure');
      END;
    `);

    await expect(
      nativeDb.upsert("invoices", {
        id: "i-rollback",
        customerId: "c-1",
        items: [{ id: "item-fail" }],
      }),
    ).rejects.toThrow("forced SQLite integration-test failure");

    expect(
      rawDb.prepare("SELECT COUNT(*) AS count FROM invoices WHERE id = ?").get("i-rollback"),
    ).toMatchObject({ count: 0 });
    rawDb.exec("DROP TRIGGER force_invoice_item_failure");

    await nativeDb.upsert("invoices", {
      id: "i-before-restore",
      customerId: "c-1",
      items: [{ id: "item-before-restore" }],
    });
    await asyncStorageMock.setItem("companyName", "Old company");

    const settingsFailure = new Error("forced settings persistence failure");
    failNextMultiSetWith(settingsFailure);

    await expect(
      nativeDb.restoreCloudSnapshot({
        schemaVersion: 1,
        createdAt: "2026-12-18T00:00:00.000Z",
        customers: [{ id: "c-new" }],
        invoices: [{ id: "i-new", customerId: "c-new", items: [] }],
        payments: [],
        settings: { companyName: "New company" },
        nextCustomerCode: "2001",
      }),
    ).rejects.toThrow("forced settings persistence failure");

    expect(await nativeDb.getAll<Record<string, unknown>>("customers")).toEqual([
      { id: "c-1", name: "Customer One" },
    ]);
    expect(await nativeDb.getAll<Record<string, unknown>>("invoices")).toEqual([
      {
        id: "i-before-restore",
        customerId: "c-1",
        items: [{ id: "item-before-restore" }],
      },
    ]);
    expect(await asyncStorageMock.getItem("companyName")).toBe("Old company");
  });
});