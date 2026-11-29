# @code1/calc-core

Engineering-calculator engine used by `apps/api` (and anything else that needs the math):
expression evaluation with units and deg/rad trig, number formatting (auto/fixed/sci/eng/hex/bin/oct),
unit conversion, and a registry of engineering formulas. Built on a private, hardened mathjs instance.

- Commands: `pnpm --filter @code1/calc-core build | typecheck | test`. Consumers import `dist/`, so rebuild after edits.
- `src/index.ts`: public API (names/signatures are a contract; types come from `@code1/shared`).
- `src/math.ts`: mathjs instances per angle mode (deg overrides trig), unsafe functions disabled, `cal` unit added.
- `src/format.ts`: `formatNumber`; `src/quantity.ts`: number + unit display (eng merges prefix: "4.7 kV").
- `src/evaluate.ts`: `evaluate`; `src/units.ts`: `unitCategories`, `convert`.
- `src/formulas/index.ts`: `formulas` registry + internal solver map (inputs converted to SI, outputs to field unit).
- Tests: `src/**/*.test.ts` (vitest, excluded from build). See `.claude/skills/add-formula` to add a formula.

Rules:
- Pure functions only: no I/O, no globals beyond the cached mathjs instances. Never mutate caller input.
- Throw `CalcError` (src/errors.ts) for every user-input problem; never leak raw mathjs errors.
- Every formula needs a test with hand-computed values (arithmetic in a comment) and error cases.
- Never re-enable `import`/`createUnit`/`evaluate`/`parse` etc. inside the instances.
