import { useMemo, useState } from "react";
import { convert, unitCategories } from "@code1/calc-core";
import { errorMessage } from "./history";

export function Units() {
  const [categoryId, setCategoryId] = useState(() => unitCategories[0]?.id ?? "");
  const category = unitCategories.find((c) => c.id === categoryId);
  const units = category?.units ?? [];
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState(() => unitCategories[0]?.units[0] ?? "");
  const [to, setTo] = useState(() => unitCategories[0]?.units[1] ?? unitCategories[0]?.units[0] ?? "");

  function changeCategory(id: string) {
    const next = unitCategories.find((c) => c.id === id);
    setCategoryId(id);
    setFrom(next?.units[0] ?? "");
    setTo(next?.units[1] ?? next?.units[0] ?? "");
  }

  const outcome = useMemo((): { display?: string; error?: string } => {
    if (!from || !to) return {};
    if (value.trim() === "") return {};
    const n = Number(value);
    if (!Number.isFinite(n)) return { error: "Enter a valid number" };
    try {
      return { display: convert({ value: n, from, to }).display };
    } catch (err) {
      return { error: errorMessage(err) };
    }
  }, [value, from, to]);

  if (unitCategories.length === 0) {
    return <p className="muted">No unit categories available.</p>;
  }

  return (
    <div className="units">
      <label className="field">
        <span>Category</span>
        <select aria-label="Category" value={categoryId} onChange={(e) => changeCategory(e.target.value)}>
          {unitCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Value</span>
        <input
          aria-label="Value"
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <div className="from-to">
        <label className="field">
          <span>From</span>
          <select aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)}>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="swap"
          aria-label="Swap units"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        >
          ⇄
        </button>
        <label className="field">
          <span>To</span>
          <select aria-label="To" value={to} onChange={(e) => setTo(e.target.value)}>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
      </div>
      <output role="status" aria-label="Conversion result" className="result" aria-live="polite">
        {outcome.display ?? ""}
      </output>
      {outcome.error && (
        <p role="alert" className="error">
          {outcome.error}
        </p>
      )}
    </div>
  );
}
