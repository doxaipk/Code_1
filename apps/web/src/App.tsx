import { useRef, useState, type KeyboardEvent } from "react";
import { Calculator } from "./Calculator";
import { Units } from "./Units";
import { Formulas } from "./Formulas";

const TABS = [
  { id: "calculator", label: "Calculator", Panel: Calculator },
  { id: "units", label: "Units", Panel: Units },
  { id: "formulas", label: "Formulas", Panel: Formulas },
] as const;

export function App() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    let next = active;
    if (e.key === "ArrowRight") next = (active + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (active - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <main className="app">
      <h1>Engineering Calculator</h1>
      <div role="tablist" aria-label="Mode" className="tabs" onKeyDown={onKeyDown}>
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${t.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t, i) => (
        <section
          key={t.id}
          role="tabpanel"
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={i !== active}
          className="panel"
        >
          <t.Panel />
        </section>
      ))}
    </main>
  );
}
