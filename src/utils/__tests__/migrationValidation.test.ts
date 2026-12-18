import { describe, expect, test } from "@jest/globals";
import {
  parseMigrationArray,
  parsePaymentMigrationArray,
} from "../../services/migrationValidation";

describe("migrationValidation", () => {
  const key = "customers";
  const invoiceKey = "invoices";

  test("returns an empty array when the legacy value is absent", () => {
    expect(parseMigrationArray(null, key, invoiceKey)).toEqual([]);
  });

  test("parses valid records with string and numeric IDs", () => {
    const raw = JSON.stringify([{ id: "c-1" }, { id: 2 }]);
    expect(parseMigrationArray(raw, key, invoiceKey)).toEqual([
      { id: "c-1" },
      { id: 2 },
    ]);
  });

  test("rejects an empty stored value instead of silently migrating it", () => {
    expect(() => parseMigrationArray("  ", key, invoiceKey)).toThrow(/خالی و نامعتبر/);
  });

  test("rejects malformed JSON", () => {
    expect(() => parseMigrationArray("{bad", key, invoiceKey)).toThrow(/JSON.*خراب/);
  });

  test("rejects a non-array root value", () => {
    expect(() => parseMigrationArray('{"id":1}', key, invoiceKey)).toThrow(/آرایه نیست/);
  });

  test("rejects records without a valid ID", () => {
    expect(() => parseMigrationArray('[{"name":"بدون شناسه"}]', key, invoiceKey)).toThrow(
      /شناسه.*معتبر نیست/,
    );
  });

  test("rejects duplicate IDs even when their primitive types differ", () => {
    expect(() => parseMigrationArray('[{"id":1},{"id":"1"}]', key, invoiceKey)).toThrow(
      /شناسه تکراری/,
    );
  });

  test("rejects a non-array items field in invoice records", () => {
    expect(() =>
      parseMigrationArray('[{"id":"i-1","items":{}}]', invoiceKey, invoiceKey),
    ).toThrow(/فیلد items.*آرایه نیست/);
  });

  test("accepts an array items field in invoice records", () => {
    expect(
      parseMigrationArray('[{"id":"i-1","items":[]}]', invoiceKey, invoiceKey),
    ).toEqual([{ id: "i-1", items: [] }]);
  });

  test("prefers current payment data when it exists", () => {
    expect(
      parsePaymentMigrationArray(
        '[{"id":"current"}]',
        '[{"id":"legacy"}]',
        "payments",
        "oldPayments",
        invoiceKey,
      ),
    ).toEqual([{ id: "current" }]);
  });

  test("falls back to legacy payment data only when current data is absent", () => {
    expect(
      parsePaymentMigrationArray(
        null,
        '[{"id":"legacy"}]',
        "payments",
        "oldPayments",
        invoiceKey,
      ),
    ).toEqual([{ id: "legacy" }]);
  });
});
