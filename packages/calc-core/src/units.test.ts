import { describe, expect, it } from "vitest";
import { CalcError, convert, unitCategories } from "./index.js";

describe("unitCategories", () => {
  it("every listed unit converts within its category", () => {
    for (const cat of unitCategories) {
      for (const u of cat.units) {
        expect(() => convert({ value: 1, from: u, to: cat.units[0] }), `${cat.id}: ${u}`).not.toThrow();
      }
    }
  });
});

describe("convert", () => {
  const cases: [string, number, string, string, number][] = [
    ["length", 1, "in", "mm", 25.4],
    ["mass", 1, "lb", "kg", 0.45359237],
    ["force", 1, "kip", "kN", 4.4482216152605],
    ["pressure", 1, "atm", "kPa", 101.325],
    ["energy", 1, "kWh", "kJ", 3600],
    ["energy (cal)", 1, "cal", "J", 4.184],
    ["power", 1, "kW", "W", 1000],
    ["area", 1, "ft^2", "in^2", 144],
    ["volume", 1, "L", "mL", 1000],
    ["voltage", 1500, "mV", "V", 1.5],
    ["current", 0.25, "A", "mA", 250],
    ["resistance", 4.7, "kohm", "ohm", 4700],
  ];
  it.each(cases)("%s: %d %s → %s", (_c, value, from, to, expected) => {
    const r = convert({ value, from, to });
    expect(r.unit).toBe(to);
    expect(r.value).toBeCloseTo(expected, 6);
  });

  it("temperature: 100 degC → 212 degF", () => {
    const r = convert({ value: 100, from: "degC", to: "degF" });
    expect(r.value).toBeCloseTo(212, 10);
    expect(r.display).toBe("212 degF");
    expect(convert({ value: 0, from: "degC", to: "K" }).value).toBeCloseTo(273.15, 10);
  });

  it("formats display", () => {
    expect(convert({ value: 4.7, from: "kohm", to: "ohm", format: { format: "eng", precision: 6 } }).display).toBe("4.7 kohm");
  });

  it("incompatible or unknown units throw CalcError", () => {
    expect(() => convert({ value: 1, from: "m", to: "kg" })).toThrow(CalcError);
    expect(() => convert({ value: 1, from: "furlongz", to: "m" })).toThrow(CalcError);
    expect(() => convert({ value: 1, from: "m", to: "5 m" })).toThrow(CalcError);
  });
});
