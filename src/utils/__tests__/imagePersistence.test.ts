import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  hasImageFile,
  readImageFile,
  resetImageFiles,
  seedImageFile,
} from "./imageFileSystemTestAdapter";
import { getRawSqliteDatabase } from "./expoSqliteTestAdapter";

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
jest.mock("expo-file-system/legacy", () => require("./imageFileSystemTestAdapter").fileSystemMock);

const { nativeDb } = jest.requireActual("../../services/database.ts") as typeof import("../../services/database");

describe("image persistence with SQLite and a file-system adapter", () => {
  beforeEach(() => {
    resetImageFiles();
  });

  it("writes Base64 image bytes and copies an existing picker file into app storage", async () => {
    const base64Image = "data:image/png;base64,SGVsbG8=";
    const savedBase64Uri = await nativeDb.persistImage(base64Image);

    expect(savedBase64Uri).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(readImageFile(savedBase64Uri!)).toBe("Hello");

    const pickerUri = "file:///picker-cache/customer-avatar.png";
    seedImageFile(pickerUri, "picker-image-bytes");
    const copiedUri = await nativeDb.persistImage(pickerUri);

    expect(copiedUri).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(copiedUri).not.toBe(pickerUri);
    expect(readImageFile(copiedUri!)).toBe("picker-image-bytes");
    expect(hasImageFile(pickerUri)).toBe(true);
  });

  it("keeps app-owned image URIs and documents the current missing-source behavior", async () => {
    const appOwnedUri = "file:///hadman-test-documents/existing.png";
    seedImageFile(appOwnedUri, "already-persisted");
    await expect(nativeDb.persistImage(appOwnedUri)).resolves.toBe(appOwnedUri);

    const missingPickerUri = "file:///picker-cache/removed-before-save.png";
    await expect(nativeDb.persistImage(missingPickerUri)).resolves.toBe(missingPickerUri);
    expect(hasImageFile(missingPickerUri)).toBe(false);
  });

  it("persists and restores customer, invoice, and payment image fields through SQLite", async () => {
    await nativeDb.getDatabase();
    const customerAvatar = "file:///picker-cache/avatar.png";
    const paymentAttachment = "file:///picker-cache/payment.png";
    seedImageFile(customerAvatar, "avatar-bytes");
    seedImageFile(paymentAttachment, "payment-bytes");

    await nativeDb.upsert("customers", {
      id: "image-customer",
      name: "Image Customer",
      avatar: customerAvatar,
    } as never);

    await nativeDb.upsert("invoices", {
      id: "image-invoice",
      customerId: "image-customer",
      sellerLogo: "data:image/png;base64,bG9nby1ieXRlcw==",
      sellerSeal: "data:image/png;base64,c2VhbC1ieXRlcw==",
      sellerSignature: "data:image/png;base64,c2lnbmF0dXJlLWJ5dGVz",
      items: [],
    } as never);

    await nativeDb.upsert("payments", {
      id: "image-payment",
      customerId: "image-customer",
      attachment: paymentAttachment,
    } as never);

    const customers = await nativeDb.getAll<Record<string, unknown>>("customers");
    const invoices = await nativeDb.getAll<Record<string, unknown>>("invoices");
    const payments = await nativeDb.getAll<Record<string, unknown>>("payments");

    const customer = customers.find((record) => record.id === "image-customer")!;
    const invoice = invoices.find((record) => record.id === "image-invoice")!;
    const payment = payments.find((record) => record.id === "image-payment")!;

    expect(customer.avatar).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(invoice.sellerLogo).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(invoice.sellerSeal).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(invoice.sellerSignature).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);
    expect(payment.attachment).toMatch(/^file:\/\/\/hadman-test-documents\/image-/);

    expect(readImageFile(customer.avatar as string)).toBe("avatar-bytes");
    expect(readImageFile(payment.attachment as string)).toBe("payment-bytes");
    expect(readImageFile(invoice.sellerLogo as string)).toBe("logo-bytes");
    expect(readImageFile(invoice.sellerSeal as string)).toBe("seal-bytes");
    expect(readImageFile(invoice.sellerSignature as string)).toBe("signature-bytes");

    const rawDb = getRawSqliteDatabase();
    expect(rawDb.prepare("SELECT COUNT(*) AS count FROM customers WHERE id = ?").get("image-customer"))
      .toMatchObject({ count: 1 });
  });
});
