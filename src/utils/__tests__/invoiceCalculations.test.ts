import { describe, expect, test } from "@jest/globals";
import { calculateInvoiceTotals } from "../invoiceCalculations";

describe("calculateInvoiceTotals", () => {
  test("calculates item totals using quantity times unit price", () => {
    expect(
      calculateInvoiceTotals(
        [
          { quantity: "2", unitPrice: "1000" },
          { quantity: "3", unitPrice: "500" },
        ],
        "",
        "",
      ),
    ).toEqual({
      grandTotal: 3500,
      discountAmount: 0,
      taxPercent: 0,
      taxableBase: 3500,
      taxAmount: 0,
      finalTotal: 3500,
    });
  });

  test("treats an empty quantity as one, preserving the existing form behavior", () => {
    expect(calculateInvoiceTotals([{ quantity: "", unitPrice: "1200" }], "", "").grandTotal)
      .toBe(1200);
  });

  test("keeps an explicit zero quantity at zero", () => {
    expect(calculateInvoiceTotals([{ quantity: "0", unitPrice: "1200" }], "", "").grandTotal)
      .toBe(0);
  });

  test("applies discount before calculating tax", () => {
    expect(calculateInvoiceTotals([{ quantity: "2", unitPrice: "1000" }], "500", "10"))
      .toEqual({
        grandTotal: 2000,
        discountAmount: 500,
        taxPercent: 10,
        taxableBase: 1500,
        taxAmount: 150,
        finalTotal: 1650,
      });
  });

  test("rounds tax to the nearest integer", () => {
    expect(calculateInvoiceTotals([{ quantity: "1", unitPrice: "105" }], "0", "10").taxAmount)
      .toBe(11);
  });

  test("does not allow discount to make the taxable base negative", () => {
    expect(calculateInvoiceTotals([{ quantity: "1", unitPrice: "100" }], "250", "10"))
      .toMatchObject({ taxableBase: 0, taxAmount: 0, finalTotal: 0 });
  });

  test("clamps negative discount and tax inputs to zero", () => {
    expect(calculateInvoiceTotals([{ quantity: "1", unitPrice: "1000" }], "-200", "-5"))
      .toMatchObject({ discountAmount: 0, taxPercent: 0, taxableBase: 1000, finalTotal: 1000 });
  });

  test("supports Persian digits in financial inputs", () => {
    expect(calculateInvoiceTotals([{ quantity: "۲", unitPrice: "۱۰۰۰" }], "۲۰۰", "۱۰"))
      .toMatchObject({ grandTotal: 2000, discountAmount: 200, taxPercent: 10, finalTotal: 1980 });
  });

  test("returns zero totals for no rows", () => {
    expect(calculateInvoiceTotals([], "", "")).toEqual({
      grandTotal: 0,
      discountAmount: 0,
      taxPercent: 0,
      taxableBase: 0,
      taxAmount: 0,
      finalTotal: 0,
    });
  });
});
