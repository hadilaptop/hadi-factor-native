import { parseNumber } from "./numberUtils";

export type InvoiceCalculationRow = {
  quantity: string;
  unitPrice: string;
};

export type InvoiceTotals = {
  grandTotal: number;
  discountAmount: number;
  taxPercent: number;
  taxableBase: number;
  taxAmount: number;
  finalTotal: number;
};

/**
 * Keeps the existing InvoiceScreen calculation rules in one testable place.
 * Empty quantity means 1; explicit zero remains 0.
 */
export const calculateInvoiceTotals = (
  rows: InvoiceCalculationRow[],
  discountInput: string | number,
  taxPercentInput: string | number,
): InvoiceTotals => {
  const grandTotal = rows.reduce((acc, row) => {
    const q = row.quantity === "" ? 1 : parseNumber(row.quantity);
    const p = parseNumber(row.unitPrice) || 0;
    return acc + q * p;
  }, 0);

  const discountAmount = Math.max(0, parseNumber(discountInput) || 0);
  const taxPercent = Math.max(0, parseNumber(taxPercentInput) || 0);
  const taxableBase = Math.max(0, grandTotal - discountAmount);
  const taxAmount = Math.round((taxableBase * taxPercent) / 100);
  const finalTotal = taxableBase + taxAmount;

  return {
    grandTotal,
    discountAmount,
    taxPercent,
    taxableBase,
    taxAmount,
    finalTotal,
  };
};
