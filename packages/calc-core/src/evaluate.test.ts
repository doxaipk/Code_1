import { describe, expect, it } from "vitest";
import { CalcError, evaluate } from "./index.js";

describe("evaluate: arithmetic", () => {
  it("respects precedence", () => {
    expect(evaluate({ expr: "2 + 3 * 4" }).value).toBe(14);
    expect(evaluate({ expr: "(2 + 3) * 4" }).value).toBe(20);
    expect(evaluate({ expr: "2^3^2" }).value).toBe(512);
    expect(evaluate({ expr: "-2^2" }).value).toBe(-4);
    expect(evaluate({ expr: "0.1 + 0.2" })).toEqual({ value: 0.30000000000000004, unit: null, display: "0.3" });
  });

  it("constants and formats", () => {
    expect(evaluate({ expr: "pi" }).display).toBe("3.14159");
    expect(evaluate({ expr: "e" }).value).toBeCloseTo(Math.E, 12);
    expect(evaluate({ expr: "4700", format: { format: "eng", precision: 6 } }).display).toBe("4.7 k");
    expect(evaluate({ expr: "255", format: { format: "hex", precision: 6 } }).display).toBe("0xff");
  });

  it("uses scope without mutating it", () => {
    const scope = { ans: 42 };
    expect(evaluate({ expr: "ans * 2", scope }).value).toBe(84);
    expect(evaluate({ expr: "ans = 1; ans + 1", scope }).value).toBe(2);
    expect(scope).toEqual({ ans: 42 });
  });
});

describe("evaluate: factorial", () => {
  it("postfix ! and factorial()", () => {
    // 5! = 5*4*3*2*1 = 120; 0! = 1; 10! = 3628800
    expect(evaluate({ expr: "5!" }).value).toBe(120);
    expect(evaluate({ expr: "factorial(5)" }).value).toBe(120);
    expect(evaluate({ expr: "0!" }).value).toBe(1);
    expect(evaluate({ expr: "10!" }).display).toBe("3628800");
    // binds tighter than ^ and *: 2 * 3! = 2 * 6 = 12
    expect(evaluate({ expr: "2 * 3!" }).value).toBe(12);
  });

  it("non-integers use the gamma function", () => {
    // 0.5! = gamma(1.5) = sqrt(pi)/2 ≈ 0.886227
    expect(evaluate({ expr: "0.5!" }).value).toBeCloseTo(Math.sqrt(Math.PI) / 2, 10);
  });

  it("negative input throws CalcError", () => {
    expect(() => evaluate({ expr: "(-1)!" })).toThrow(CalcError);
  });
});

describe("evaluate: angles", () => {
  it("rad by default", () => {
    expect(evaluate({ expr: "sin(pi / 2)" }).value).toBe(1);
    expect(evaluate({ expr: "sin(30)" }).value).toBeCloseTo(Math.sin(30), 12);
  });

  it("deg mode", () => {
    const r = evaluate({ expr: "sin(30)", angle: "deg" });
    expect(r.value).toBe(0.5);
    expect(r.display).toBe("0.5");
    expect(evaluate({ expr: "cos(90)", angle: "deg" }).display).toBe("0");
    expect(evaluate({ expr: "tan(45)", angle: "deg" }).value).toBe(1);
    expect(evaluate({ expr: "asin(0.5)", angle: "deg" }).value).toBe(30);
    expect(evaluate({ expr: "atan2(1, 1)", angle: "deg" }).value).toBe(45);
    expect(evaluate({ expr: "acos(0)", angle: "deg" }).value).toBe(90);
    // explicit units still work in deg mode
    expect(evaluate({ expr: "sin((pi / 6) rad)", angle: "deg" }).value).toBeCloseTo(0.5, 12);
    expect(evaluate({ expr: "sin(30 deg)", angle: "rad" }).value).toBeCloseTo(0.5, 12);
    expect(() => evaluate({ expr: "sin(2 m)", angle: "deg" })).toThrow(CalcError);
  });

  it("does not leak between modes", () => {
    evaluate({ expr: "sin(30)", angle: "deg" });
    expect(evaluate({ expr: "asin(1)", angle: "rad" }).value).toBeCloseTo(Math.PI / 2, 12);
    expect(evaluate({ expr: "asin(1)", angle: "deg" }).value).toBe(90);
  });
});

describe("evaluate: units", () => {
  it("10 kohm * 2 mA → 20 V", () => {
    expect(evaluate({ expr: "10 kohm * 2 mA" })).toEqual({ value: 20, unit: "V", display: "20 V" });
  });

  it("5 kN / 2 cm^2 to MPa → 25 MPa", () => {
    const r = evaluate({ expr: "5 kN / 2 cm^2 to MPa" });
    expect(r.unit).toBe("MPa");
    expect(r.value).toBeCloseTo(25, 10);
    expect(r.display).toBe("25 MPa");
  });

  it("100 psi to kPa ≈ 689.476 kPa", () => {
    const r = evaluate({ expr: "100 psi to kPa" });
    expect(r.unit).toBe("kPa");
    expect(r.value).toBeCloseTo(689.476, 3);
    expect(r.display).toBe("689.476 kPa");
  });

  it("eng format merges prefix into simple units", () => {
    expect(evaluate({ expr: "4700 V", format: { format: "eng", precision: 6 } }).display).toBe("4.7 kV");
    expect(evaluate({ expr: "2 m * 3 m" }).display).toBe("6 m^2");
  });
});

describe("evaluate: other results", () => {
  it("booleans and matrices have null value", () => {
    expect(evaluate({ expr: "3 > 2" })).toEqual({ value: null, unit: null, display: "true" });
    expect(evaluate({ expr: "[1, 2] * 2" })).toEqual({ value: null, unit: null, display: "[2, 4]" });
    expect(evaluate({ expr: "sqrt(-4)" })).toEqual({ value: null, unit: null, display: "2i" });
    expect(() => evaluate({ expr: "sin" })).toThrow(CalcError);
  });
});

describe("evaluate: errors", () => {
  it.each(["2 +", "foo + 1", "1 m + 1 s", "unknownfn(2)", ""])("%j throws CalcError", (expr) => {
    expect(() => evaluate({ expr })).toThrow(CalcError);
  });

  it.each([
    "f(x) = x^2",
    'import({}, {})',
    'createUnit("foo")',
    'evaluate("1+1")',
    'parse("1+1")',
    'simplify("x+x")',
    'derivative("x^2", "x")',
  ])("disallows %s", (expr) => {
    expect(() => evaluate({ expr })).toThrow(CalcError);
  });
});
