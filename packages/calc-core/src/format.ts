import type { FormatOptions } from "@code1/shared";

const PREFIXES: Record<number, string> = {
  [-12]: "p", [-9]: "n", [-6]: "µ", [-3]: "m", 0: "", 3: "k", 6: "M", 9: "G", 12: "T",
};
/** mathjs spelling of each display prefix (µ is "u" in mathjs) */
export const MATHJS_PREFIX: Record<string, string> = { p: "p", n: "n", "µ": "u", m: "m", k: "k", M: "M", G: "G", T: "T" };

function nonFinite(value: number): string {
  return Number.isNaN(value) ? "NaN" : value > 0 ? "Infinity" : "-Infinity";
}

/** Trim mantissa to `precision` significant figures and drop trailing zeros. */
function sig(x: number, precision: number): string {
  return String(Number(x.toPrecision(precision)));
}

/** Split into engineering mantissa/exponent (exponent multiple of 3). */
export function engParts(value: number, precision: number): { mantissa: string; exp: number } {
  if (value === 0) return { mantissa: "0", exp: 0 };
  let exp = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
  let m = Number((value / 10 ** exp).toPrecision(precision));
  if (Math.abs(m) >= 1000) {
    exp += 3;
    m = Number((value / 10 ** exp).toPrecision(precision));
  } else if (Math.abs(m) < 1) {
    exp -= 3;
    m = Number((value / 10 ** exp).toPrecision(precision));
  }
  return { mantissa: String(m), exp };
}

export function prefixFor(exp: number): string | undefined {
  return PREFIXES[exp];
}

function intBase(value: number, base: number, prefix: string): string {
  const n = Math.round(value);
  const s = Math.abs(n).toString(base);
  return (n < 0 ? "-" : "") + prefix + s;
}

/** Format a number for display. eng uses SI prefixes (4700 -> "4.7 k"). hex/bin/oct round to integer. */
export function formatNumber(value: number, opts?: Partial<FormatOptions>): string {
  const format = opts?.format ?? "auto";
  const precision = opts?.precision ?? 6;
  if (!Number.isFinite(value)) return nonFinite(value);
  if (Object.is(value, -0)) value = 0;
  switch (format) {
    case "fixed":
      return value.toFixed(precision);
    case "sci":
      return value.toExponential(precision - 1);
    case "eng": {
      const { mantissa, exp } = engParts(value, precision);
      if (exp === 0) return mantissa;
      const p = PREFIXES[exp];
      return p !== undefined ? `${mantissa} ${p}` : `${mantissa}e${exp > 0 ? "+" : ""}${exp}`;
    }
    case "hex":
      return intBase(value, 16, "0x");
    case "bin":
      return intBase(value, 2, "0b");
    case "oct":
      return intBase(value, 8, "0o");
    case "auto":
    default: {
      if (value !== 0 && (Math.abs(value) < 1e-6 || Math.abs(value) >= 1e9)) {
        return value.toExponential(precision - 1).replace(/\.?0+e/, "e");
      }
      return sig(value, precision);
    }
  }
}
