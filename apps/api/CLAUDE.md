# @code1/api

Fastify v5 REST API for todos, backed by an in-memory store (data resets on restart).

## Commands (run from repo root)
- `pnpm --filter @code1/api dev` – tsx watch on http://127.0.0.1:3001 (override with `PORT`)
- `pnpm --filter @code1/api build` / `typecheck` / `test` (vitest)

## Layout
- `src/app.ts` – `buildApp(store?)`; all routes live here under `/api` (health, todos CRUD)
- `src/store.ts` – `TodoStore` in-memory class (list/get/create/update/remove)
- `src/server.ts` – entry point that calls `listen`
- `src/*.test.ts` – tests via `app.inject()`; excluded from the build

## Rules
- Request/response shapes come from `@code1/shared` (zod schemas + types). Never redefine them here;
  change the schema in `packages/shared` and rebuild it instead.
- Validate bodies with `Schema.safeParse`; errors respond `{ error: string }` with 400/404.
