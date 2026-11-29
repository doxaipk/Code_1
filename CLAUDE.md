# Code_1

pnpm + TypeScript monorepo for a small Todo app: a Fastify API, a React web client, and a shared
package that defines the API contract.

## Layout

- `packages/shared` (`@code1/shared`): zod schemas + inferred types for `Todo`, `CreateTodo`,
  `UpdateTodo`. Single source of truth for the API contract. Built to `dist/`.
- `apps/api` (`@code1/api`): Fastify v5, in-memory store, routes under `/api/todos`, port 3001.
  Tests use vitest + `app.inject`.
- `apps/web` (`@code1/web`): React 18 + Vite, port 5173, proxies `/api` to the API.
  Tests use vitest + Testing Library.
- `tsconfig.base.json`: shared compiler options; every package's `tsconfig.json` extends it.

Each package may have its own `CLAUDE.md` with package-specific notes.

## Commands (run from the repo root)

- `pnpm install`: install all workspace deps
- `pnpm dev`: run api + web in parallel
- `pnpm build`: `pnpm -r build` (topological; builds `shared` first)
- `pnpm test`: run every package's tests
- `pnpm typecheck`: typecheck every package
- `pnpm --filter @code1/api test`: scope any script to one package

`@code1/shared` must be built before dependents typecheck or test. If you see missing
`@code1/shared` types, run `pnpm build` (or `pnpm --filter @code1/shared build`).

## Conventions

- Shared types first: never redefine Todo shapes in an app. Import schemas/types from
  `@code1/shared`.
- To change the contract: edit `packages/shared` first, rebuild it, then update `apps/api`
  (validation + handlers + tests) and `apps/web` (client + UI + tests) in the same change.
- Every API route needs tests (vitest + `app.inject`), covering success and validation errors.
- Internal deps use `workspace:*`. Package names are `@code1/<name>`.
- ESM everywhere (`"type": "module"`), strict TypeScript.
- Before finishing any task: `pnpm build && pnpm test` must pass (`pnpm typecheck` too for
  type-only changes).

## Claude Code config (`.claude/`)

- `settings.json`: shared permissions (pnpm/git read commands allowed; `.env*` reads denied).
  Personal overrides go in `.claude/settings.local.json` (not committed).
- `agents/`: subagents `api-dev` (apps/api), `web-dev` (apps/web), `reviewer` (read-only review).
- `skills/new-package/`: steps for adding a workspace package.
- `commands/test-all.md`: `/test-all` builds, tests, and summarizes failures.
