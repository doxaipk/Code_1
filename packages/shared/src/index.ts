import { z } from "zod";

// ---- Shared enums -------------------------------------------------------
export const AngleModeSchema = z.enum(["deg", "rad"]);
export type AngleMode = z.infer<typeof AngleModeSchema>;

export const NumberFormatSchema = z.enum(["auto", "fixed", "sci", "eng", "hex", "bin", "oct"]);
export type NumberFormat = z.infer<typeof NumberFormatSchema>;

export const FormatOptionsSchema = z.object({
  format: NumberFormatSchema.default("auto"),
  /** significant figures (auto/sci/eng) or decimal places (fixed) */
  precision: z.number().int().min(1).max(15).default(6),
});
export type FormatOptions = z.infer<typeof FormatOptionsSchema>;

// ---- Evaluate -----------------------------------------------------------
export const EvaluateRequestSchema = z.object({
  expr: z.string().trim().min(1, "expr is required").max(1000),
  angle: AngleModeSchema.default("rad"),
  format: FormatOptionsSchema.optional(),
  /** variables available in the expression, e.g. { ans: 42 } */
  scope: z.record(z.number()).optional(),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;

export interface EvaluateResult {
  /** numeric value expressed in `unit` (null if result is non-numeric) */
  value: number | null;
  /** unit of the result, e.g. "V" or "MPa"; null when dimensionless */
  unit: string | null;
  /** formatted display string including unit */
  display: string;
}

// ---- Units --------------------------------------------------------------
export const ConvertRequestSchema = z.object({
  value: z.number(),
  from: z.string().trim().min(1),
  to: z.string().trim().min(1),
  format: FormatOptionsSchema.optional(),
});
export type ConvertRequest = z.infer<typeof ConvertRequestSchema>;

export interface ConvertResult {
  value: number;
  unit: string;
  display: string;
}

export interface UnitCategory {
  id: string; // e.g. "length"
  name: string; // e.g. "Length"
  units: string[]; // mathjs unit names, e.g. ["mm","cm","m","km","in","ft"]
}

// ---- Formulas -----------------------------------------------------------
export interface FormulaField {
  key: string; // e.g. "R"
  label: string; // e.g. "Resistance"
  unit: string; // default unit, e.g. "ohm"
}

export interface FormulaDef {
  id: string; // e.g. "ohms-law"
  name: string;
  category: "electrical" | "mechanical" | "fluids";
  description: string;
  /** human-readable equations, e.g. ["V = I·R", "P = V·I"] */
  equations: string[];
  inputs: FormulaField[];
  outputs: FormulaField[];
}

export const FormulaSolveRequestSchema = z.object({
  /** each input: numeric value plus optional unit (defaults to the field's unit) */
  inputs: z.record(z.object({ value: z.number(), unit: z.string().optional() })),
  format: FormatOptionsSchema.optional(),
});
export type FormulaSolveRequest = z.infer<typeof FormulaSolveRequestSchema>;

export interface FormulaSolveResult {
  outputs: Record<string, { value: number; unit: string; display: string }>;
}

export interface ApiError {
  error: string;
}
