import type { EvaluateRequest, EvaluateResult } from "@code1/shared";
import type { MathNode, Unit } from "mathjs";
import { CalcError } from "./errors.js";
import { formatNumber } from "./format.js";
import { getMath } from "./math.js";
import { errorMessage, formatQuantity } from "./quantity.js";

/** Evaluate an expression (units allowed, e.g. "10 kohm * 2 mA"). Throws CalcError on bad input. */
export function evaluate(req: Omit<EvaluateRequest, "angle"> & { angle?: EvaluateRequest["angle"] }): EvaluateResult {
  const expr = (req.expr ?? "").trim();
  if (!expr) throw new CalcError("Expression is empty");
  const { math, parse } = getMath(req.angle === "deg" ? "deg" : "rad");

  let node: MathNode;
  try {
    node = parse(expr);
  } catch (err) {
    throw new CalcError(errorMessage(err));
  }
  if (node.filter((n) => n.type === "FunctionAssignmentNode").length > 0) {
    throw new CalcError("Defining functions is not allowed");
  }

  // copy so assignments inside the expression never touch the caller's scope
  const scope = new Map<string, unknown>(Object.entries(req.scope ?? {}));
  let result: unknown;
  try {
    result = node.compile().evaluate(scope);
  } catch (err) {
    throw new CalcError(errorMessage(err));
  }
  // "a = 2; a * 3" → ResultSet; use the last value
  if (result && typeof result === "object" && (result as { isResultSet?: boolean }).isResultSet) {
    const entries = (result as { entries: unknown[] }).entries;
    result = entries[entries.length - 1];
  }

  const fmt = req.format;
  if (typeof result === "number") {
    return { value: result, unit: null, display: formatNumber(result, fmt) };
  }
  if (math.isUnit(result)) {
    const u = result as Unit;
    // simplify derived units, e.g. kohm*mA → V (mathjs leaves explicit "to" targets alone)
    const simplified = u.simplify();
    const unit = simplified.formatUnits();
    const value = simplified.toNumber();
    if (!unit) return { value, unit: null, display: formatNumber(value, fmt) };
    return { value, unit, display: formatQuantity(value, unit, fmt) };
  }
  if (result === undefined) throw new CalcError("Expression has no value");
  if (typeof result === "function") throw new CalcError("Result is a function; call it with arguments");
  try {
    return { value: null, unit: null, display: math.format(result, { precision: fmt?.precision ?? 6 }) };
  } catch (err) {
    throw new CalcError(errorMessage(err));
  }
}
