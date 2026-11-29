import { describe, expect, it } from "vitest";
import { CalcError, formulas, getFormula, solveFormula } from "../index.js";

const v = (value: number, unit?: string) => ({ value, unit });

describe("formula registry", () => {
  it("lists all formulas with unique ids", () => {
    const ids = formulas.map((f) => f.id);
    expect(ids).toEqual([
      "ohms-law",
      "voltage-divider",
      "rc-time-constant",
      "stress-strain",
      "beam-center-load",
      "reynolds-number",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getFormula("ohms-law")?.category).toBe("electrical");
    expect(getFormula("nope")).toBeUndefined();
  });

  it("unknown id / missing input throw CalcError", () => {
    expect(() => solveFormula("nope", { inputs: {} })).toThrow(CalcError);
    expect(() => solveFormula("ohms-law", { inputs: { I: v(1) } })).toThrow(/Missing input "R"/);
    expect(() => solveFormula("ohms-law", { inputs: { I: v(1, "kg"), R: v(1) } })).toThrow(CalcError);
  });
});

describe("ohms-law", () => {
  it("V = I·R, P = I²·R", () => {
    // V = 2 A * 5 ohm = 10 V; P = 2^2 * 5 = 20 W
    const { outputs } = solveFormula("ohms-law", { inputs: { I: v(2), R: v(5) } });
    expect(outputs.V).toEqual({ value: 10, unit: "V", display: "10 V" });
    expect(outputs.P.value).toBeCloseTo(20, 10);
  });
  it("accepts non-default units", () => {
    // 20 mA * 1 kohm = 20 V; P = 0.02^2 * 1000 = 0.4 W
    const { outputs } = solveFormula("ohms-law", { inputs: { I: v(20, "mA"), R: v(1, "kohm") } });
    expect(outputs.V.value).toBeCloseTo(20, 10);
    expect(outputs.P.value).toBeCloseTo(0.4, 10);
  });
  it("R <= 0 throws", () => {
    expect(() => solveFormula("ohms-law", { inputs: { I: v(1), R: v(0) } })).toThrow(CalcError);
  });
});

describe("voltage-divider", () => {
  it("Vin 12 V, R1 10k, R2 4.7k", () => {
    // Vout = 12 * 4700 / 14700 = 3.836735 V; I = 12 / 14700 = 0.816327 mA
    const { outputs } = solveFormula("voltage-divider", {
      inputs: { Vin: v(12), R1: v(10, "kohm"), R2: v(4.7, "kohm") },
    });
    expect(outputs.Vout.value).toBeCloseTo(3.836735, 5);
    expect(outputs.Vout.display).toBe("3.83673 V");
    expect(outputs.I.unit).toBe("mA");
    expect(outputs.I.value).toBeCloseTo(0.816327, 5);
  });
  it("non-positive resistor throws", () => {
    expect(() => solveFormula("voltage-divider", { inputs: { Vin: v(12), R1: v(-1), R2: v(1) } })).toThrow(CalcError);
  });
});

describe("rc-time-constant", () => {
  it("R 1 kohm, C 1 uF", () => {
    // tau = 1000 * 1e-6 = 1e-3 s = 1 ms; fc = 1 / (2π * 1e-3) = 159.1549 Hz
    const { outputs } = solveFormula("rc-time-constant", { inputs: { R: v(1000), C: v(1) } });
    expect(outputs.tau.value).toBeCloseTo(1, 10);
    expect(outputs.tau.unit).toBe("ms");
    expect(outputs.fc.value).toBeCloseTo(159.1549, 3);
  });
  it("C in nF", () => {
    // tau = 10e3 * 100e-9 = 1e-3 s = 1 ms
    const { outputs } = solveFormula("rc-time-constant", { inputs: { R: v(10, "kohm"), C: v(100, "nF") } });
    expect(outputs.tau.value).toBeCloseTo(1, 10);
  });
  it("C <= 0 throws", () => {
    expect(() => solveFormula("rc-time-constant", { inputs: { R: v(1), C: v(0) } })).toThrow(CalcError);
  });
});

describe("stress-strain", () => {
  it("F 1000 N, A 10 mm², E 200 GPa, L 1000 mm", () => {
    // sigma = 1000 / 10e-6 = 1e8 Pa = 100 MPa; strain = 1e8 / 200e9 = 5e-4; dL = 5e-4 * 1 m = 0.5 mm
    const { outputs } = solveFormula("stress-strain", {
      inputs: { F: v(1000), A: v(10), E: v(200), L: v(1000) },
    });
    expect(outputs.sigma.value).toBeCloseTo(100, 8);
    expect(outputs.strain).toEqual({ value: outputs.strain.value, unit: "", display: "0.0005" });
    expect(outputs.strain.value).toBeCloseTo(5e-4, 12);
    expect(outputs.dL.value).toBeCloseTo(0.5, 10);
  });
  it("A <= 0 throws", () => {
    expect(() =>
      solveFormula("stress-strain", { inputs: { F: v(1), A: v(0), E: v(200), L: v(1) } }),
    ).toThrow(/greater than zero/);
  });
});

describe("beam-center-load", () => {
  it("P 10 kN, L 4 m, E 200 GPa, I 8000 cm^4", () => {
    // I = 8000 cm^4 = 8000e-8 m^4 = 8e-5 m^4
    // δ = P L³ / (48 E I) = 10e3 * 64 / (48 * 200e9 * 8e-5) = 640000 / 7.68e8 = 8.3333e-4 m = 0.83333 mm
    // Mmax = P L / 4 = 10 kN * 4 m / 4 = 10 kN*m
    const { outputs } = solveFormula("beam-center-load", {
      inputs: { P: v(10), L: v(4), E: v(200), I: v(8000) },
    });
    expect(outputs.deflection.value).toBeCloseTo(0.833333, 5);
    expect(outputs.deflection.unit).toBe("mm");
    expect(outputs.Mmax.value).toBeCloseTo(10, 10);
    expect(outputs.Mmax.display).toBe("10 kN*m");
  });
  it("I <= 0 throws", () => {
    expect(() =>
      solveFormula("beam-center-load", { inputs: { P: v(1), L: v(1), E: v(1), I: v(0) } }),
    ).toThrow(CalcError);
  });
});

describe("reynolds-number", () => {
  it("water in a 50 mm pipe at 1 m/s", () => {
    // Re = 1000 * 1 * 0.05 / 0.001 = 50000
    const { outputs } = solveFormula("reynolds-number", {
      inputs: { rho: v(1000), v: v(1), D: v(50), mu: v(0.001) },
    });
    expect(outputs.Re.value).toBeCloseTo(50000, 6);
    expect(outputs.Re.display).toBe("50000");
  });
  it("mu <= 0 throws", () => {
    expect(() =>
      solveFormula("reynolds-number", { inputs: { rho: v(1000), v: v(1), D: v(50), mu: v(0) } }),
    ).toThrow(CalcError);
  });
});
