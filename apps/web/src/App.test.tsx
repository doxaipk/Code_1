import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import type { EvaluateResult, FormulaDef, UnitCategory } from "@code1/shared";

const fakes = vi.hoisted(() => {
  class CalcError extends Error {}
  const unitCategories: UnitCategory[] = [
    { id: "length", name: "Length", units: ["m", "cm", "mm"] },
    { id: "mass", name: "Mass", units: ["kg", "g"] },
  ];
  const formulas: FormulaDef[] = [
    {
      id: "ohms-law",
      name: "Ohm's law",
      category: "electrical",
      description: "Voltage from current and resistance",
      equations: ["V = I·R", "P = V·I"],
      inputs: [
        { key: "I", label: "Current", unit: "A" },
        { key: "R", label: "Resistance", unit: "ohm" },
      ],
      outputs: [
        { key: "V", label: "Voltage", unit: "V" },
        { key: "P", label: "Power", unit: "W" },
      ],
    },
  ];
  return { CalcError, unitCategories, formulas };
});

vi.mock("@code1/calc-core", () => ({
  CalcError: fakes.CalcError,
  unitCategories: fakes.unitCategories,
  formulas: fakes.formulas,
  getFormula: (id: string) => fakes.formulas.find((f) => f.id === id),
  formatNumber: (v: number) => String(v),
  evaluate: vi.fn(
    ({ expr, scope }: { expr: string; scope?: Record<string, number> }): EvaluateResult => {
      if (expr === "ans*2") {
        const v = (scope?.ans ?? NaN) * 2;
        return { value: v, unit: null, display: String(v) };
      }
      if (expr === "1+2") return { value: 3, unit: null, display: "3" };
      throw new fakes.CalcError("Unexpected end of expression");
    },
  ),
  convert: ({ value, from, to }: { value: number; from: string; to: string }) => {
    const factor: Record<string, number> = { m: 1, cm: 0.01, mm: 0.001, kg: 1, g: 0.001 };
    const v = (value * factor[from]!) / factor[to]!;
    return { value: v, unit: to, display: `${v} ${to}` };
  },
  solveFormula: (_id: string, req: { inputs: Record<string, { value: number }> }) => {
    const I = req.inputs.I!.value;
    const R = req.inputs.R!.value;
    const V = I * R;
    return {
      outputs: {
        V: { value: V, unit: "V", display: `${V} V` },
        P: { value: V * I, unit: "W", display: `${V * I} W` },
      },
    };
  },
}));

import { App } from "./App";
import { evaluate } from "@code1/calc-core";
import { HISTORY_KEY } from "./history";

beforeEach(() => {
  localStorage.clear();
  vi.mocked(evaluate).mockClear();
});

describe("Calculator", () => {
  it("evaluates on Enter, shows the result and adds history", () => {
    render(<App />);
    const input = screen.getByRole("textbox", { name: "Expression" });
    fireEvent.change(input, { target: { value: "1+2" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("3");
    const history = screen.getByRole("list", { name: "History" });
    expect(within(history).getByRole("button", { name: "1+2 = 3" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)).toHaveLength(1);
    expect(vi.mocked(evaluate)).toHaveBeenCalledWith(
      expect.objectContaining({ expr: "1+2", angle: "deg", format: { format: "auto", precision: 6 } }),
    );
  });

  it("builds expressions from the keypad and passes ans via scope", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    fireEvent.click(screen.getByRole("button", { name: "+" }));
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getByRole("textbox", { name: "Expression" })).toHaveValue("1+2");
    fireEvent.click(screen.getByRole("button", { name: "=" }));
    expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("3");

    fireEvent.click(screen.getByRole("button", { name: "C" }));
    expect(screen.getByRole("textbox", { name: "Expression" })).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "ans" }));
    fireEvent.click(screen.getByRole("button", { name: "×" }));
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    fireEvent.click(screen.getByRole("button", { name: "RAD" }));
    fireEvent.click(screen.getByRole("button", { name: "=" }));

    expect(vi.mocked(evaluate)).toHaveBeenLastCalledWith(
      expect.objectContaining({ expr: "ans*2", angle: "rad", scope: { ans: 3 } }),
    );
    expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("6");
    const items = within(screen.getByRole("list", { name: "History" })).getAllByRole("button");
    expect(items.map((b) => b.textContent)).toEqual(["ans*2 = 6", "1+2 = 3"]);
  });

  it("inserts ! from the factorial key", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(screen.getByRole("button", { name: "Factorial" }));
    expect(screen.getByRole("textbox", { name: "Expression" })).toHaveValue("5!");
  });

  it("shows an alert on evaluation errors", () => {
    render(<App />);
    const input = screen.getByRole("textbox", { name: "Expression" });
    fireEvent.change(input, { target: { value: "1+" } });
    fireEvent.click(screen.getByRole("button", { name: "=" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Unexpected end of expression");
  });

  it("re-inserts an expression when a history entry is clicked", () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ expr: "1+2", display: "3", value: 3 }]));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "1+2 = 3" }));
    expect(screen.getByRole("textbox", { name: "Expression" })).toHaveValue("1+2");
  });
});

describe("Units", () => {
  it("shows a live conversion result", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Units" }));
    expect(screen.getByRole("tab", { name: "Units" })).toHaveAttribute("aria-selected", "true");

    fireEvent.change(screen.getByRole("spinbutton", { name: "Value" }), { target: { value: "2" } });
    expect(screen.getByRole("status", { name: "Conversion result" })).toHaveTextContent("200 cm");

    fireEvent.click(screen.getByRole("button", { name: "Swap units" }));
    expect(screen.getByRole("combobox", { name: "From" })).toHaveValue("cm");
    expect(screen.getByRole("status", { name: "Conversion result" })).toHaveTextContent("0.02 m");

    fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "mass" } });
    expect(screen.getByRole("status", { name: "Conversion result" })).toHaveTextContent("2000 g");
  });
});

describe("Formulas", () => {
  it("renders inputs for the formula and shows outputs on Solve", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Formulas" }));
    const panel = screen.getByRole("tabpanel", { name: "Formulas" });

    expect(within(panel).getByRole("combobox", { name: "Formula" })).toHaveValue("ohms-law");
    expect(within(panel).getByText("Voltage from current and resistance")).toBeInTheDocument();
    expect(within(panel).getByText("V = I·R")).toBeInTheDocument();

    fireEvent.change(within(panel).getByRole("spinbutton", { name: "Current (A)" }), {
      target: { value: "2" },
    });
    fireEvent.change(within(panel).getByRole("spinbutton", { name: "Resistance (ohm)" }), {
      target: { value: "5" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Solve" }));

    const table = within(panel).getByRole("table", { name: "Outputs" });
    expect(within(table).getByRole("row", { name: "Voltage 10 V" })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: "Power 20 W" })).toBeInTheDocument();
  });

  it("shows an alert when an input is missing", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Formulas" }));
    fireEvent.click(screen.getByRole("button", { name: "Solve" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a number for Current");
  });
});
