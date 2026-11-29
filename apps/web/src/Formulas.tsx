import { useState } from "react";
import { formulas, getFormula, solveFormula } from "@code1/calc-core";
import type { FormulaDef, FormulaSolveResult } from "@code1/shared";
import { errorMessage } from "./history";

const CATEGORY_NAMES: Record<FormulaDef["category"], string> = {
  electrical: "Electrical",
  mechanical: "Mechanical",
  fluids: "Fluids",
};

function groupByCategory(defs: FormulaDef[]): [FormulaDef["category"], FormulaDef[]][] {
  const groups = new Map<FormulaDef["category"], FormulaDef[]>();
  for (const f of defs) {
    const list = groups.get(f.category) ?? [];
    list.push(f);
    groups.set(f.category, list);
  }
  return [...groups.entries()];
}

export function Formulas() {
  const [formulaId, setFormulaId] = useState(() => formulas[0]?.id ?? "");
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<FormulaSolveResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formula = getFormula(formulaId);

  if (formulas.length === 0) {
    return <p className="muted">No formulas available.</p>;
  }

  function select(id: string) {
    setFormulaId(id);
    setValues({});
    setResult(null);
    setError(null);
  }

  function solve() {
    if (!formula) return;
    const inputs: Record<string, { value: number }> = {};
    for (const field of formula.inputs) {
      const raw = (values[field.key] ?? "").trim();
      const n = Number(raw);
      if (raw === "" || !Number.isFinite(n)) {
        setError(`Enter a number for ${field.label}`);
        setResult(null);
        return;
      }
      inputs[field.key] = { value: n };
    }
    try {
      setResult(solveFormula(formula.id, { inputs }));
      setError(null);
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    }
  }

  return (
    <div className="formulas">
      <label className="field">
        <span>Formula</span>
        <select aria-label="Formula" value={formulaId} onChange={(e) => select(e.target.value)}>
          {groupByCategory(formulas).map(([cat, defs]) => (
            <optgroup key={cat} label={CATEGORY_NAMES[cat] ?? cat}>
              {defs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {formula && (
        <form
          className="formula"
          aria-label={formula.name}
          onSubmit={(e) => {
            e.preventDefault();
            solve();
          }}
        >
          <p className="muted">{formula.description}</p>
          <ul className="equations" aria-label="Equations">
            {formula.equations.map((eq) => (
              <li key={eq}>
                <code>{eq}</code>
              </li>
            ))}
          </ul>
          <div className="inputs">
            {formula.inputs.map((field) => {
              const label = `${field.label} (${field.unit})`;
              return (
                <label key={field.key} className="field">
                  <span>{label}</span>
                  <input
                    aria-label={label}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={values[field.key] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                  />
                </label>
              );
            })}
          </div>
          <button type="submit" className="primary">
            Solve
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {formula && result && (
        <table className="outputs" aria-label="Outputs">
          <thead>
            <tr>
              <th scope="col">Output</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {formula.outputs.map((field) => {
              const out = result.outputs[field.key];
              return (
                <tr key={field.key}>
                  <th scope="row">{field.label}</th>
                  <td>{out ? out.display : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
