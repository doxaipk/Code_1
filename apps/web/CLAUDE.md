# apps/web (@code1/web)

React 18 + Vite SPA: an engineering calculator. It computes **locally** by importing `@code1/calc-core`
(no API calls). Three tabs (`role=tablist`): Calculator, Units, Formulas.

## Layout
- `src/App.tsx` — tabs + tabpanels (all panels stay mounted; inactive ones are `hidden`).
- `src/Calculator.tsx` — expression input, keypad, DEG/RAD, format/precision, history (`ans` passed via `scope`).
- `src/Units.tsx` — live unit conversion from `unitCategories` / `convert`.
- `src/Formulas.tsx` — formula picker grouped by category, inputs per `FormulaDef.inputs`, outputs table via `solveFormula`.
- `src/history.ts` — localStorage history (key `code1.calc.history`, max 20, all access in try/catch).

## Commands (from repo root)
- `pnpm --filter @code1/web dev` — Vite dev server on http://localhost:5173
- `pnpm --filter @code1/web build` — typecheck + production build to `dist/`
- `pnpm --filter @code1/web typecheck`
- `pnpm --filter @code1/web test` — Vitest (jsdom + Testing Library)

## Notes
- `@code1/shared` and `@code1/calc-core` resolve to their built `dist/`; run
  `pnpm --filter @code1/shared build && pnpm --filter @code1/calc-core build` after changing them.
- The Vite `/api` proxy to port 3001 is still configured but unused by the UI.

## Rules
- Use types from `@code1/shared` (`AngleMode`, `NumberFormat`, `FormulaDef`, `FormulaSolveResult`, ...); never redeclare them.
- All math goes through `@code1/calc-core`; don't reimplement evaluation, conversion or formatting here.
- calc-core throws (`CalcError`) on bad input — catch and show the message in a `role="alert"`.
- Tests mock the engine with `vi.mock("@code1/calc-core", ...)` fakes so they don't depend on it.
  Keep accessible names stable since tests query by them: `Expression`, `Result`, `DEG`/`RAD`, `Format`,
  `Precision`, keypad labels (`=`, `C`, `⌫`, `×`, `Factorial`, ...), `History`, `Category`, `Value`, `From`, `To`,
  `Swap units`, `Conversion result`, `Formula`, `<label> (<unit>)`, `Solve`, `Outputs`.
