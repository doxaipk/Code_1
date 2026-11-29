# @code1/api

Fastify v5 REST API for the engineering calculator. Stateless: all math lives in
`@code1/calc-core`; this package only validates requests and maps errors to HTTP.

## Commands (run from repo root)
- `pnpm --filter @code1/api dev` – tsx watch on http://127.0.0.1:3001 (override with `PORT`)
- `pnpm --filter @code1/api build` / `typecheck` / `test` (vitest)
- Rebuild deps first when they change: `pnpm --filter @code1/shared build && pnpm --filter @code1/calc-core build`

## Endpoints (all under `/api`)
| Method | Path                        | Body                        | Response             |
|--------|-----------------------------|-----------------------------|----------------------|
| GET    | `/api/health`               | –                           | `{ status: "ok" }`   |
| POST   | `/api/evaluate`             | `EvaluateRequestSchema`     | `EvaluateResult`     |
| POST   | `/api/convert`              | `ConvertRequestSchema`      | `ConvertResult`      |
| GET    | `/api/units`                | –                           | `UnitCategory[]`     |
| GET    | `/api/formulas`             | –                           | `FormulaDef[]`       |
| POST   | `/api/formulas/:id/solve`   | `FormulaSolveRequestSchema` | `FormulaSolveResult` |

## Errors
All errors respond `{ error: string }` (`ApiError`).
- 400: zod validation failure, or a `CalcError` thrown by calc-core (bad expression, unknown or
  incompatible unit, missing formula input); also Fastify client errors such as malformed JSON.
- 404: unknown formula id (checked with `getFormula` before solving).
- 500: anything else (message hidden as `internal server error`).

## Layout
- `src/app.ts` – `buildApp()`; all routes plus the central error handler
- `src/server.ts` – entry point that calls `listen`
- `src/*.test.ts` – tests via `app.inject()`; excluded from the build

## Rules
- Request/response shapes come from `@code1/shared` (zod schemas + types). Never redefine them here;
  change the schema in `packages/shared` and rebuild it instead.
- Never implement calculation logic here; add it to `@code1/calc-core`.
- Validate bodies with the shared schemas via `parse()` in `app.ts` (throws -> 400).
- Every route change needs `app.inject` tests for success and error paths.
