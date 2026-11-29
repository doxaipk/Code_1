import type { ConvertRequest, ConvertResult, UnitCategory } from "@code1/shared";
import { CalcError } from "./errors.js";
import { getMath } from "./math.js";
import { errorMessage, formatQuantity } from "./quantity.js";

export const unitCategories: UnitCategory[] = [
  { id: "length", name: "Length", units: ["mm", "cm", "m", "km", "in", "ft", "yd", "mi"] },
  { id: "mass", name: "Mass", units: ["g", "kg", "lb", "oz", "tonne"] },
  { id: "force", name: "Force", units: ["N", "kN", "lbf", "kip"] },
  { id: "pressure", name: "Pressure", units: ["Pa", "kPa", "MPa", "bar", "psi", "atm"] },
  { id: "energy", name: "Energy", units: ["J", "kJ", "kWh", "cal", "BTU"] },
  { id: "power", name: "Power", units: ["W", "kW", "hp"] },
  { id: "temperature", name: "Temperature", units: ["degC", "degF", "K"] },
  { id: "area", name: "Area", units: ["mm^2", "cm^2", "m^2", "in^2", "ft^2"] },
  { id: "volume", name: "Volume", units: ["mL", "L", "m^3", "gal", "ft^3"] },
  { id: "voltage", name: "Voltage", units: ["V", "mV", "kV"] },
  { id: "current", name: "Current", units: ["A", "mA"] },
  { id: "resistance", name: "Resistance", units: ["ohm", "kohm", "Mohm"] },
];

/** Convert value between units. Throws CalcError on unknown/incompatible units. */
export function convert(req: ConvertRequest): ConvertResult {
  const { math } = getMath();
  if (!Number.isFinite(req.value)) throw new CalcError("Value must be a finite number");
  const from = req.from.trim();
  const to = req.to.trim();
  let value: number;
  try {
    const src = math.unit(req.value, from);
    const target = math.unit(to); // validates the target unit name
    if (target.value !== null) throw new Error(`Invalid target unit "${to}"`);
    value = src.toNumber(to);
  } catch (err) {
    throw new CalcError(errorMessage(err));
  }
  return { value, unit: to, display: formatQuantity(value, to, req.format) };
}
