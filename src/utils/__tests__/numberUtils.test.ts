import { describe, expect, it } from "@jest/globals";
import {
  formatNumber,
  parseNumber,
  toPersianDigits,
} from "../numberUtils";

describe("numberUtils", () => {
  describe("parseNumber", () => {
    it("returns zero for zero and empty input", () => {
      expect(parseNumber(0)).toBe(0);
      expect(parseNumber("0")).toBe(0);
      expect(parseNumber("")).toBe(0);
    });

    it("parses negative integer values", () => {
      expect(parseNumber("-125")).toBe(-125);
    });

    it("parses Persian digits and thousands separators", () => {
      expect(parseNumber("۱۲۳,۴۵۶")).toBe(123456);
    });

    it("returns zero for non-numeric input", () => {
      expect(parseNumber("not-a-number")).toBe(0);
    });
  });

  describe("formatNumber", () => {
    it("formats integer values with Persian digits", () => {
      expect(formatNumber(1234567)).toBe("۱,۲۳۴,۵۶۷");
    });

    it("formats negative integer values", () => {
      expect(formatNumber(-125)).toBe("-۱۲۵");
    });

    it("returns an empty string for invalid input", () => {
      expect(formatNumber("not-a-number")).toBe("");
    });
  });

  describe("toPersianDigits", () => {
    it("converts ASCII digits without changing other characters", () => {
      expect(toPersianDigits("Invoice 2026")).toBe("Invoice ۲۰۲۶");
    });
  });
});
