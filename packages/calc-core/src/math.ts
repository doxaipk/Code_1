import { all, create, type MathJsInstance } from "mathjs";

/** Functions disabled for security (mathjs "security" docs recommendation). */
const DISABLED = [
  "import",
  "createUnit",
  "evaluate",
  "parse",
  "compile",
  "simplify",
  "simplifyConstant",
  "simplifyCore",
  "derivative",
  "resolve",
  "rationalize",
  "reviver",
  "chain",
  "help",
] as const;

export interface SafeMath {
  math: MathJsInstance;
  /** parse captured before `parse` was disabled inside the instance */
  parse: MathJsInstance["parse"];
}

const DEG = Math.PI / 180;

/** Snap trig noise: |x| < 1e-12 → 0, otherwise round to 15 significant digits (sin(30°) → 0.5). */
function snap(x: number): number {
  if (!Number.isFinite(x)) return x;
  if (Math.abs(x) < 1e-12) return 0;
  return Number(x.toPrecision(15));
}

function build(angle: "rad" | "deg"): SafeMath {
  const math = create(all, {}) as MathJsInstance;
  math.createUnit({ cal: { definition: "4.184 J", prefixes: "short" } });

  if (angle === "deg") {
    const orig = {
      sin: math.sin, cos: math.cos, tan: math.tan, sec: math.sec, csc: math.csc, cot: math.cot,
      asin: math.asin, acos: math.acos, atan: math.atan, atan2: math.atan2,
    } as unknown as Record<string, (...a: unknown[]) => unknown>;
    const isCollection = (x: unknown) => Array.isArray(x) || math.isMatrix(x);
    // forward trig: plain number arg is in degrees
    const fwd = (name: string) => {
      const f = (x: unknown): unknown => {
        if (typeof x === "number") return snap(orig[name](x * DEG) as number);
        if (isCollection(x)) return math.map(x as number[], (v: unknown) => f(v) as number);
        // Units (e.g. "30 deg", "1 rad") keep their own angle; non-angle units throw
        if (math.isUnit(x)) {
          if (!x.equalBase(math.unit("rad"))) throw new TypeError(`Unit in function ${name} is no angle`);
          return snap(orig[name](x.toNumber("rad")) as number);
        }
        return orig[name](x);
      };
      return f;
    };
    // inverse trig: real number result is returned in degrees
    const inv = (name: string) => {
      const f = (...args: unknown[]): unknown => {
        if (args.length === 1 && isCollection(args[0])) return math.map(args[0] as number[], (v: unknown) => f(v) as number);
        const r = orig[name](...args);
        return typeof r === "number" ? snap(r / DEG) : r;
      };
      return f;
    };
    math.import(
      {
        sin: fwd("sin"), cos: fwd("cos"), tan: fwd("tan"), sec: fwd("sec"), csc: fwd("csc"), cot: fwd("cot"),
        asin: inv("asin"), acos: inv("acos"), atan: inv("atan"), atan2: inv("atan2"),
      },
      { override: true },
    );
  }

  const parse = math.parse;
  const disabled: Record<string, () => never> = {};
  for (const name of DISABLED) {
    disabled[name] = () => {
      throw new Error(`Function ${name} is disabled`);
    };
  }
  math.import(disabled, { override: true });
  return { math, parse };
}

const cache = new Map<string, SafeMath>();

/** Private, hardened mathjs instance per angle mode (never shared between modes). */
export function getMath(angle: "rad" | "deg" = "rad"): SafeMath {
  let m = cache.get(angle);
  if (!m) {
    m = build(angle);
    cache.set(angle, m);
  }
  return m;
}
