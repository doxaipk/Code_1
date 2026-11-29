import { describe, expect, it } from "vitest";
import { formatNumber } from "./index.js";

describe("formatNumber", () => {
  it("auto: sig figs, trims zeros, exponent outside [1e-6, 1e9)", () => {
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatNumber(Math.PI)).toBe("3.14159");
    expect(formatNumber(Math.PI, { precision: 3 })).toBe("3.14");
    expect(formatNumber(12)).toBe("12");
    expect(formatNumber(-0)).toBe("0");
    expect(formatNumber(1e-7)).toBe("1e-7");
    expect(formatNumber(123456789012)).toBe("1.23457e+11");
  });

  it("fixed", () => {
    expect(formatNumber(3.14159, { format: "fixed", precision: 2 })).toBe("3.14");
    expect(formatNumber(2, { format: "fixed", precision: 3 })).toBe("2.000");
  });

  it("sci", () => {
    expect(formatNumber(4700, { format: "sci", precision: 3 })).toBe("4.70e+3");
    expect(formatNumber(0.00012345, { format: "sci", precision: 2 })).toBe("1.2e-4");
  });

  it("eng: SI prefixes", () => {
    const eng = (v: number) => formatNumber(v, { format: "eng" });
    expect(eng(4700)).toBe("4.7 k");
    expect(eng(0.0000022)).toBe("2.2 µ");
    expect(eng(12)).toBe("12");
    expect(eng(0)).toBe("0");
    expect(eng(3.3e-12)).toBe("3.3 p");
    expect(eng(10e-9)).toBe("10 n");
    expect(eng(0.015)).toBe("15 m");
    expect(eng(2.5e6)).toBe("2.5 M");
    expect(eng(1e9)).toBe("1 G");
    expect(eng(4.2e12)).toBe("4.2 T");
    expect(eng(-4700)).toBe("-4.7 k");
    expect(eng(999999.9)).toBe("1 M"); // rounding carries into next prefix
    expect(eng(1.5e15)).toBe("1.5e+15"); // beyond T: exponent fallback
  });

  it("hex/bin/oct", () => {
    expect(formatNumber(255, { format: "hex" })).toBe("0xff");
    expect(formatNumber(10, { format: "bin" })).toBe("0b1010");
    expect(formatNumber(8, { format: "oct" })).toBe("0o10");
    expect(formatNumber(-255, { format: "hex" })).toBe("-0xff");
    expect(formatNumber(9.6, { format: "hex" })).toBe("0xa");
  });

  it("non-finite", () => {
    for (const format of ["auto", "eng", "hex", "fixed"] as const) {
      expect(formatNumber(NaN, { format })).toBe("NaN");
      expect(formatNumber(Infinity, { format })).toBe("Infinity");
      expect(formatNumber(-Infinity, { format })).toBe("-Infinity");
    }
  });
});
