import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import * as FileSystem from "expo-file-system/legacy";
import { nativeDb } from "../../services/database";
import { addCustomer, getCustomers, saveCustomers } from "../../storage/customerStorage";
import { getInvoices, saveInvoice } from "../../storage/invoiceStorage";
import { getPayments, savePayment } from "../../storage/paymentStorage";

jest.mock("../../services/database", () => ({
  nativeDb: {
    getAll: jest.fn(), getMeta: jest.fn(), setMeta: jest.fn(),
    upsert: jest.fn(), upsertMany: jest.fn(), replaceAll: jest.fn(), delete: jest.fn(),
  },
}));

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///app-documents/",
  EncodingType: { Base64: "base64" },
  writeAsStringAsync: jest.fn(),
}));

const db = nativeDb as jest.Mocked<typeof nativeDb>;

beforeEach(() => {
  jest.clearAllMocks();
  db.getAll.mockResolvedValue([] as never);
  db.getMeta.mockResolvedValue(null as never);
  db.setMeta.mockResolvedValue(undefined as never);
  db.upsert.mockResolvedValue(undefined as never);
  db.upsertMany.mockResolvedValue(undefined as never);
  db.replaceAll.mockResolvedValue(undefined as never);
  db.delete.mockResolvedValue(undefined as never);
});

describe("customer storage", () => {
  it("saves the complete customer list", async () => {
    const customers = [{ id: "c-1", name: "Customer One", customerCode: 1001 }];
    await expect(saveCustomers(customers)).resolves.toBe(true);
    expect(db.replaceAll).toHaveBeenCalledWith("customers", customers);
  });

  it("restores customers with their IDs and customer codes", async () => {
    const customers = [{ id: "c-1", name: "Customer One", customerCode: 1001 }];
    db.getAll.mockResolvedValue(customers as never);
    db.getMeta.mockResolvedValue("1002" as never);
    await expect(getCustomers()).resolves.toEqual(customers);
    expect(db.getAll).toHaveBeenCalledWith("customers");
  });

  it("adds a customer using its original ID", async () => {
    const customer = { id: "c-2", name: "Customer Two" };
    await expect(addCustomer(customer)).resolves.toBe(true);
    expect(db.upsert).toHaveBeenCalledWith("customers", customer);
  });
});

describe("invoice storage", () => {
  it("saves and restores an invoice with its customer ID", async () => {
    const invoice = { id: "i-1", customerId: "c-1", type: "sale", number: 1, date: "2026-12-18", amount: 2500 };
    db.getAll.mockResolvedValue([invoice] as never);
    await expect(saveInvoice(invoice)).resolves.toBe(true);
    expect(db.upsert).toHaveBeenCalledWith("invoices", invoice);
    await expect(getInvoices()).resolves.toEqual([invoice]);
    expect(db.getAll).toHaveBeenCalledWith("invoices");
  });
});

describe("payment storage", () => {
  it("saves and restores a payment with its customer ID", async () => {
    const payment = { id: "p-1", customerId: "c-1", date: "2026-12-18", amount: 1200, method: "cash" };
    db.getAll.mockResolvedValue([payment] as never);
    await expect(savePayment(payment)).resolves.toBe(true);
    expect(db.upsert).toHaveBeenCalledWith("payments", payment);
    await expect(getPayments()).resolves.toEqual([payment]);
    expect(db.getAll).toHaveBeenCalledWith("payments");
  });

  it("persists an image attachment before saving the payment", async () => {
    const payment = { id: "p-2", customerId: "c-1", date: "2026-12-18", amount: 300, attachment: "data:image/png;base64,ZmFrZQ==" };
    await expect(savePayment(payment)).resolves.toBe(true);
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      expect.stringMatching(/^file:\/\/\/app-documents\/payment-/),
      "ZmFrZQ==",
      { encoding: FileSystem.EncodingType.Base64 },
    );
    expect(db.upsert).toHaveBeenCalledWith("payments", expect.objectContaining({
      id: "p-2", customerId: "c-1",
      attachment: expect.stringMatching(/^file:\/\/\/app-documents\/payment-/),
    }));
  });
});

describe("customer, invoice, and payment relationships", () => {
  it("keeps the same customer ID on related invoice and payment records", async () => {
    const customerId = "customer-42";
    const invoice = { id: "invoice-42", customerId, type: "sale", number: 42, date: "2026-12-18", amount: 900 };
    const payment = { id: "payment-42", customerId, date: "2026-12-18", amount: 400 };
    await saveInvoice(invoice);
    await savePayment(payment);
    expect(db.upsert).toHaveBeenNthCalledWith(1, "invoices", invoice);
    expect(db.upsert).toHaveBeenNthCalledWith(2, "payments", payment);
    expect(invoice.customerId).toBe(payment.customerId);
  });
});
