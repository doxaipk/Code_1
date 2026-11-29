import type { FormatOptions } from "@code1/shared";
import { engParts, formatNumber, MATHJS_PREFIX, prefixFor } from "./format.js";
import { getMath } from "./math.js";

/** True if `unit` is a single unprefixed, non-offset unit that accepts SI prefix `p` (e.g. "V" + "k"). */
function canAttachPrefix(unit: string, p: string): boolean {
  if (!/^[A-Za-z]+$/.test(unit)) return false;
  const { math } = getMath();
  try {
    const base = math.unit(1, unit);
    const u = base.units[0];
    if (base.units.length !== 1 || u.power !== 1 || (u.prefix as unknown as { name: string }).name !== "" || u.unit.offset !== 0) return false;
    const pref = math.unit(1, MATHJS_PREFIX[p] + unit).units[0];
    return pref.unit.name === u.unit.name;
  } catch {
    return false;
  }
}

/** Format value + unit. In eng mode a prefix merges into a simple unit ("4.7 kV"). */
export function formatQuantity(value: number, unit: string, opts?: Partial<FormatOptions>): string {
  const format = opts?.format ?? "auto";
  if (!unit) return formatNumber(value, opts);
  if (format === "eng" && Number.isFinite(value)) {
    const { mantissa, exp } = engParts(value, opts?.precision ?? 6);
    const p = prefixFor(exp);
    if (exp === 0) return `${mantissa} ${unit}`;
    if (p !== undefined && canAttachPrefix(unit, p)) return `${mantissa} ${p}${unit}`;
    return `${mantissa}e${exp > 0 ? "+" : ""}${exp} ${unit}`;
  }
  return `${formatNumber(value, opts)} ${unit}`;
}

/** Normalize an error into a clean message string. */
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
