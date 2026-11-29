# Code_1

pnpm + TypeScript monorepo for an **engineering calculator**: expression evaluation with units,
unit conversion, and a library of engineering formulas. One pure math engine (`calc-core`) is
shared by a Fastify API and a React web UI that computes in the browser.

## Layout

- `packages/shared` (`@code1/shared`): zod schemas + types for the contract (`EvaluateRequest`,
  `ConvertRequest`, `FormulaSolveRequest`, `FormulaDef`, `FormulaField`, `EvaluateResult`,
  `UnitCategory`, `FormatOptions`, `AngleMode`, `NumberFormat`). Built to `dist/`.
- `packages/calc-core` (`@code1/calc-core`): pure TS engine on mathjs, no I/O.
  `evaluate.ts` (expressions, units, deg/rad), `units.ts` (`convert`, `unitCategories`),
  `format.ts` (auto/fixed/sci/eng/hex/bin/oct), `formulas/index.ts` (registry: `formulas`,
  `getFormula`, `solveFormula`), `errors.ts` (`CalcError`). Vitest tests in `src/**/*.test.ts`.
- `apps/api` (`@code1/api`): Fastify, port 3001. `GET /api/health`, `POST /api/evaluate`,
  `POST /api/convert`, `GET /api/units`, `GET /api/formulas`, `POST /api/formulas/:id/solve`.
- `apps/web` (`@code1/web`): React + Vite, port 5173. Tabs Calculator / Units / Formulas;
  imports `calc-core` directly (no API round-trip needed).
- `tsconfig.base.json`: shared compiler options; every package's `tsconfig.json` extends it.

Build order: `shared` → `calc-core` → `api`/`web` (`pnpm -r build` handles it). Packages may
have their own `CLAUDE.md` with local notes.

## Commands (run from the repo root)

- `pnpm install` / `pnpm dev` (api + web in parallel)
- `pnpm build` (topological), `pnpm typecheck`, `pnpm test`
- `pnpm --filter @code1/calc-core test`: scope any script to one package

If dependents show missing `@code1/shared` or `@code1/calc-core` types, run `pnpm build`.

## Conventions

- **Contracts live in `shared`.** Request/response shapes are defined once there; never
  redefine them in calc-core, api or web.
- **All math lives in `calc-core`.** Never compute, convert units or format numbers in
  `apps/api` or `apps/web`; call calc-core.
- **calc-core stays pure**: no I/O, no Node/browser APIs, no globals; deterministic functions.
- **User errors throw `CalcError`** (bad expression, unknown unit, missing/invalid input). The
  API maps `CalcError` to 400 `{ error }`; anything else is a bug (500).
- **Every formula/feature has a test** with expected values hand-checked, the arithmetic shown
  in a comment (e.g. `// V = 2 A * 5 ohm = 10 V`). Compare floats with `toBeCloseTo`.
- API routes are tested with vitest + `app.inject` (success + validation/CalcError paths).
- Internal deps use `workspace:*`; names are `@code1/<name>`; ESM and strict TS everywhere.
- Before finishing any task: `pnpm build && pnpm typecheck && pnpm test` must pass.

## Claude Code config (`.claude/`)

- `settings.json`: shared permissions (pnpm/git read commands allowed; `.env*` reads denied).
  Personal overrides go in `.claude/settings.local.json` (not committed).
- `agents/`: `calc-core` (math/units/formulas engine), `api-dev` (apps/api HTTP layer),
  `web-dev` (apps/web UI), `reviewer` (read-only review).
- `skills/add-formula/`: steps for adding an engineering formula end to end.
- `skills/new-package/`: steps for adding a workspace package.
- `commands/test-all.md`: `/test-all` builds, tests, and summarizes failures.
