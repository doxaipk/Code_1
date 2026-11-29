import type { FormulaDef, FormulaSolveRequest, FormulaSolveResult } from "@code1/shared";
import { CalcError } from "../errors.js";
import { getMath } from "../math.js";
import { errorMessage, formatQuantity } from "../quantity.js";

/** SI values keyed by field key */
type Values = Record<string, number>;

interface FormulaImpl {
  def: FormulaDef;
  /** SI unit each input is converted to before solving */
  inputSI: Record<string, string>;
  /** keys of inputs that must be > 0 */
  positive: string[];
  /** SI unit each output is computed in ("" = dimensionless) */
  outputSI: Record<string, string>;
  solve: (x: Values) => Values;
}

const impls: FormulaImpl[] = [
  {
    def: {
      id: "ohms-law",
      name: "Ohm's law",
      category: "electrical",
      description: "Voltage across and power dissipated in a resistor carrying a current.",
      equations: ["V = I·R", "P = I²·R"],
      inputs: [
        { key: "I", label: "Current", unit: "A" },
        { key: "R", label: "Resistance", unit: "ohm" },
      ],
      outputs: [
        { key: "V", label: "Voltage", unit: "V" },
        { key: "P", label: "Power", unit: "W" },
      ],
    },
    inputSI: { I: "A", R: "ohm" },
    positive: ["R"],
    outputSI: { V: "V", P: "W" },
    solve: ({ I, R }) => ({ V: I * R, P: I * I * R }),
  },
  {
    def: {
      id: "voltage-divider",
      name: "Voltage divider",
      category: "electrical",
      description: "Output voltage of an unloaded two-resistor divider and the current through it.",
      equations: ["Vout = Vin·R2 / (R1 + R2)", "I = Vin / (R1 + R2)"],
      inputs: [
        { key: "Vin", label: "Input voltage", unit: "V" },
        { key: "R1", label: "R1 (top)", unit: "ohm" },
        { key: "R2", label: "R2 (bottom)", unit: "ohm" },
      ],
      outputs: [
        { key: "Vout", label: "Output voltage", unit: "V" },
        { key: "I", label: "Divider current", unit: "mA" },
      ],
    },
    inputSI: { Vin: "V", R1: "ohm", R2: "ohm" },
    positive: ["R1", "R2"],
    outputSI: { Vout: "V", I: "A" },
    solve: ({ Vin, R1, R2 }) => ({ Vout: (Vin * R2) / (R1 + R2), I: Vin / (R1 + R2) }),
  },
  {
    def: {
      id: "rc-time-constant",
      name: "RC time constant",
      category: "electrical",
      description: "Time constant and -3 dB cutoff frequency of a first-order RC circuit.",
      equations: ["τ = R·C", "fc = 1 / (2π·R·C)"],
      inputs: [
        { key: "R", label: "Resistance", unit: "ohm" },
        { key: "C", label: "Capacitance", unit: "uF" },
      ],
      outputs: [
        { key: "tau", label: "Time constant", unit: "ms" },
        { key: "fc", label: "Cutoff frequency", unit: "Hz" },
      ],
    },
    inputSI: { R: "ohm", C: "F" },
    positive: ["R", "C"],
    outputSI: { tau: "s", fc: "Hz" },
    solve: ({ R, C }) => ({ tau: R * C, fc: 1 / (2 * Math.PI * R * C) }),
  },
  {
    def: {
      id: "stress-strain",
      name: "Axial stress & strain",
      category: "mechanical",
      description: "Normal stress, strain and elongation of a bar under axial load (linear elastic).",
      equations: ["σ = F / A", "ε = σ / E", "ΔL = ε·L"],
      inputs: [
        { key: "F", label: "Axial force", unit: "N" },
        { key: "A", label: "Cross-section area", unit: "mm^2" },
        { key: "E", label: "Young's modulus", unit: "GPa" },
        { key: "L", label: "Original length", unit: "mm" },
      ],
      outputs: [
        { key: "sigma", label: "Stress", unit: "MPa" },
        { key: "strain", label: "Strain", unit: "" },
        { key: "dL", label: "Elongation", unit: "mm" },
      ],
    },
    inputSI: { F: "N", A: "m^2", E: "Pa", L: "m" },
    positive: ["A", "E", "L"],
    outputSI: { sigma: "Pa", strain: "", dL: "m" },
    solve: ({ F, A, E, L }) => {
      const sigma = F / A;
      const strain = sigma / E;
      return { sigma, strain, dL: strain * L };
    },
  },
  {
    def: {
      id: "beam-center-load",
      name: "Beam: simply supported, center load",
      category: "mechanical",
      description: "Maximum deflection and bending moment of a simply supported beam with a point load at midspan.",
      equations: ["δmax = P·L³ / (48·E·I)", "Mmax = P·L / 4"],
      inputs: [
        { key: "P", label: "Point load", unit: "kN" },
        { key: "L", label: "Span", unit: "m" },
        { key: "E", label: "Young's modulus", unit: "GPa" },
        { key: "I", label: "Second moment of area", unit: "cm^4" },
      ],
      outputs: [
        { key: "deflection", label: "Max deflection", unit: "mm" },
        { key: "Mmax", label: "Max bending moment", unit: "kN*m" },
      ],
    },
    inputSI: { P: "N", L: "m", E: "Pa", I: "m^4" },
    positive: ["L", "E", "I"],
    outputSI: { deflection: "m", Mmax: "N*m" },
    solve: ({ P, L, E, I }) => ({ deflection: (P * L ** 3) / (48 * E * I), Mmax: (P * L) / 4 }),
  },
  {
    def: {
      id: "reynolds-number",
      name: "Reynolds number (pipe)",
      category: "fluids",
      description: "Reynolds number for flow in a circular pipe (laminar < ~2300, turbulent > ~4000).",
      equations: ["Re = ρ·v·D / μ"],
      inputs: [
        { key: "rho", label: "Density", unit: "kg/m^3" },
        { key: "v", label: "Mean velocity", unit: "m/s" },
        { key: "D", label: "Pipe diameter", unit: "mm" },
        { key: "mu", label: "Dynamic viscosity", unit: "Pa*s" },
      ],
      outputs: [{ key: "Re", label: "Reynolds number", unit: "" }],
    },
    inputSI: { rho: "kg/m^3", v: "m/s", D: "m", mu: "Pa*s" },
    positive: ["rho", "D", "mu"],
    outputSI: { Re: "" },
    solve: ({ rho, v, D, mu }) => ({ Re: (rho * v * D) / mu }),
  },
];

export const formulas: FormulaDef[] = impls.map((i) => i.def);
const solvers = new Map<string, FormulaImpl>(impls.map((i) => [i.def.id, i]));

export function getFormula(id: string): FormulaDef | undefined {
  return formulas.find((f) => f.id === id);
}

/** Convert `value unit` to `si` (plain number if si is ""). */
function toUnit(value: number, from: string, to: string, label: string): number {
  if (!to && !from) return value;
  const { math } = getMath();
  try {
    return math.unit(value, from).toNumber(to);
  } catch (err) {
    throw new CalcError(`${label}: ${errorMessage(err)}`);
  }
}

/** Solve formula `id`. Throws CalcError if id unknown or inputs missing/invalid. */
export function solveFormula(id: string, req: FormulaSolveRequest): FormulaSolveResult {
  const impl = solvers.get(id);
  if (!impl) throw new CalcError(`Unknown formula "${id}"`);
  const inputs = req?.inputs ?? {};

  const si: Values = {};
  for (const field of impl.def.inputs) {
    const given = inputs[field.key];
    if (!given || typeof given.value !== "number") {
      throw new CalcError(`Missing input "${field.key}" (${field.label})`);
    }
    if (!Number.isFinite(given.value)) throw new CalcError(`Input "${field.key}" must be a finite number`);
    const v = toUnit(given.value, given.unit?.trim() || field.unit, impl.inputSI[field.key], `Input "${field.key}"`);
    if (impl.positive.includes(field.key) && !(v > 0)) {
      throw new CalcError(`Input "${field.key}" (${field.label}) must be greater than zero`);
    }
    si[field.key] = v;
  }

  const raw = impl.solve(si);
  const outputs: FormulaSolveResult["outputs"] = {};
  for (const field of impl.def.outputs) {
    const siUnit = impl.outputSI[field.key];
    const value = siUnit ? toUnit(raw[field.key], siUnit, field.unit, `Output "${field.key}"`) : raw[field.key];
    if (!Number.isFinite(value)) throw new CalcError(`Output "${field.key}" is not finite`);
    outputs[field.key] = { value, unit: field.unit, display: formatQuantity(value, field.unit, req?.format) };
  }
  return { outputs };
}
