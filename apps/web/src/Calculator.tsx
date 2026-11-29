import { useEffect, useRef, useState } from "react";
import { evaluate } from "@code1/calc-core";
import type { AngleMode, NumberFormat } from "@code1/shared";
import { errorMessage, HISTORY_MAX, loadHistory, saveHistory, type HistoryEntry } from "./history";

const FORMATS: NumberFormat[] = ["auto", "fixed", "sci", "eng", "hex", "bin", "oct"];

interface Key {
  label: string;
  insert?: string;
  action?: "clear" | "backspace" | "evaluate";
  name?: string;
  kind?: "fn" | "op" | "ctl" | "eq";
}

const KEYS: Key[] = [
  { label: "sin", insert: "sin(", kind: "fn" },
  { label: "cos", insert: "cos(", kind: "fn" },
  { label: "tan", insert: "tan(", kind: "fn" },
  { label: "C", action: "clear", name: "C", kind: "ctl" },
  { label: "⌫", action: "backspace", name: "⌫", kind: "ctl" },
  { label: "asin", insert: "asin(", kind: "fn" },
  { label: "acos", insert: "acos(", kind: "fn" },
  { label: "atan", insert: "atan(", kind: "fn" },
  { label: "(", insert: "(", kind: "op" },
  { label: ")", insert: ")", kind: "op" },
  { label: "ln", insert: "log(", kind: "fn" },
  { label: "log", insert: "log10(", kind: "fn" },
  { label: "sqrt", insert: "sqrt(", kind: "fn" },
  { label: "^", insert: "^", kind: "op" },
  { label: "÷", insert: "/", kind: "op" },
  { label: "7", insert: "7" },
  { label: "8", insert: "8" },
  { label: "9", insert: "9" },
  { label: "pi", insert: "pi", kind: "fn" },
  { label: "×", insert: "*", kind: "op" },
  { label: "4", insert: "4" },
  { label: "5", insert: "5" },
  { label: "6", insert: "6" },
  { label: "e", insert: "e", kind: "fn" },
  { label: "−", insert: "-", kind: "op" },
  { label: "1", insert: "1" },
  { label: "2", insert: "2" },
  { label: "3", insert: "3" },
  { label: "ans", insert: "ans", kind: "fn" },
  { label: "+", insert: "+", kind: "op" },
  { label: "0", insert: "0" },
  { label: ".", insert: "." },
  { label: "n!", insert: "!", name: "Factorial", kind: "op" },
  { label: "=", action: "evaluate", kind: "eq" },
];

export function Calculator() {
  const [expr, setExpr] = useState("");
  const [angle, setAngle] = useState<AngleMode>("deg");
  const [format, setFormat] = useState<NumberFormat>("auto");
  const [precision, setPrecision] = useState(6);
  const [result, setResult] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const lastValue = history.find((h) => h.value !== null)?.value ?? null;

  function insert(text: string) {
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    const next = expr.slice(0, start) + text + expr.slice(end);
    setExpr(next);
    const caret = start + text.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }

  function backspace() {
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    if (start !== end) {
      setExpr(expr.slice(0, start) + expr.slice(end));
    } else if (start > 0) {
      setExpr(expr.slice(0, start - 1) + expr.slice(start));
    }
  }

  function clear() {
    setExpr("");
    setResult("");
    setError(null);
  }

  function run() {
    const trimmed = expr.trim();
    if (!trimmed) return;
    const p = Math.min(15, Math.max(1, Math.round(precision) || 6));
    try {
      const res = evaluate({
        expr: trimmed,
        angle,
        format: { format, precision: p },
        scope: lastValue !== null ? { ans: lastValue } : undefined,
      });
      setResult(res.display);
      setError(null);
      setHistory((h) =>
        [{ expr: trimmed, display: res.display, value: res.value }, ...h].slice(0, HISTORY_MAX),
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function onKey(k: Key) {
    if (k.action === "clear") clear();
    else if (k.action === "backspace") backspace();
    else if (k.action === "evaluate") run();
    else if (k.insert) insert(k.insert);
  }

  return (
    <div className="calc">
      <div className="display">
        <input
          ref={inputRef}
          className="expr"
          aria-label="Expression"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="e.g. 10 kohm * 2 mA"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              run();
            }
          }}
        />
        <output role="status" aria-label="Result" className="result" aria-live="polite">
          {result}
        </output>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>

      <div className="options">
        <div role="group" aria-label="Angle mode" className="segmented">
          {(["deg", "rad"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={angle === m}
              className={angle === m ? "active" : undefined}
              onClick={() => setAngle(m)}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Format</span>
          <select
            aria-label="Format"
            value={format}
            onChange={(e) => setFormat(e.target.value as NumberFormat)}
          >
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Precision</span>
          <input
            aria-label="Precision"
            type="number"
            min={1}
            max={15}
            value={precision}
            onChange={(e) => setPrecision(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="keypad">
        {KEYS.map((k) => (
          <button
            key={k.label}
            type="button"
            aria-label={k.name}
            className={["key", k.kind ?? "num"].join(" ")}
            onClick={() => onKey(k)}
          >
            {k.label}
          </button>
        ))}
      </div>

      <section className="history" aria-labelledby="history-heading">
        <div className="history-head">
          <h2 id="history-heading">History</h2>
          {history.length > 0 && (
            <button type="button" className="link" onClick={() => setHistory([])}>
              Clear history
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="muted">No calculations yet.</p>
        ) : (
          <ul aria-label="History">
            {history.map((h, i) => (
              <li key={`${i}-${h.expr}`}>
                <button type="button" onClick={() => insert(h.expr)}>
                  {h.expr} = {h.display}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
