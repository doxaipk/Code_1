---
name: add-formula
description: Add a new engineering formula (electrical, mechanical, fluids, ...) to the calculator's formula library in packages/calc-core, with a solver, hand-checked tests, and README entry. Use when asked to add, implement or support a new engineering formula or equation.
---

# Add an engineering formula

Formulas live in `packages/calc-core/src/formulas/` and are registered in `index.ts`
(`formulas: FormulaDef[]` plus an internal solver map keyed by id). The API
(`GET /api/formulas`, `POST /api/formulas/:id/solve`) and the web Formulas tab read the
registry, so no api/web changes are needed.

## Steps

1. **Hand-calculate first.** Pick a realistic example and work it out by hand (or with
   independent reference values). Write the arithmetic down; it becomes the test comment.

2. **Define the `FormulaDef`** (type from `@code1/shared`):
   - `id`: kebab-case, unique (e.g. `"capacitor-energy"`).
   - `category`: `"electrical" | "mechanical" | "fluids"` (to add one, extend the union in
     `packages/shared` first and rebuild it).
   - `name`, `description`, `equations` (human-readable, e.g. `["E = ½·C·V²"]`).
   - `inputs` / `outputs`: `{ key, label, unit }` where `unit` is the default mathjs unit
     name (e.g. `"uF"`, `"V"`, `"J"`).

3. **Write the solver** and register it in the solver map next to the def:
   - Convert each input to SI with mathjs (`unit(value, unit ?? field.unit).toNumber(SI)`),
     so callers can pass any compatible unit. Unknown/incompatible units → `CalcError`.
   - Missing inputs, and values that must be positive (lengths, resistances, viscosity...)
     but are `<= 0` or non-finite → throw `CalcError` with a clear message naming the field.
   - Compute in SI, then convert each output to its field's default unit.
   - Keep it pure: no I/O, no globals.

4. **Add a vitest test** (`src/formulas/*.test.ts`):
   - Expected values hand-computed, arithmetic in a comment, e.g.
     `// E = 0.5 * 100e-6 F * (12 V)^2 = 7.2e-3 J`; compare with `toBeCloseTo`.
   - One case with non-default input units (e.g. `nF`, `kV`) to prove SI conversion.
   - Error cases: missing input and non-positive input throw `CalcError`.
   - The new id appears in `formulas` and `getFormula(id)` returns it.

5. **Build and verify** from the repo root:
   ```sh
   pnpm build && pnpm typecheck && pnpm test
   ```

6. **Check it surfaces automatically**: with `pnpm dev` running,
   `curl -s localhost:3001/api/formulas` lists the new id, and
   `POST /api/formulas/<id>/solve` returns the hand-computed value. In the web app
   (localhost:5173) the Formulas tab shows it with no UI changes.

7. **Update the README** formula list under Features (name and id).
