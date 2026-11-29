# apps/web (@code1/web)

React 18 + Vite SPA for the todo app. Talks to the API in `apps/api` via `src/api.ts`.

## Commands (from repo root)
- `pnpm --filter @code1/web dev` — Vite dev server on http://localhost:5173
- `pnpm --filter @code1/web build` — typecheck + production build to `dist/`
- `pnpm --filter @code1/web typecheck`
- `pnpm --filter @code1/web test` — Vitest (jsdom + Testing Library)

## Notes
- The dev server proxies `/api` to http://127.0.0.1:3001; start the API too. Always call relative `/api/...` URLs, never hardcode the host.
- `@code1/shared` resolves to its built `dist/`; run `pnpm --filter @code1/shared build` after changing it.

## Rules
- Use `Todo`, `CreateTodo`, `UpdateTodo` types from `@code1/shared`; never redeclare API shapes locally.
- All network calls go through `src/api.ts`.
- Tests mock `fetch` with `vi.stubGlobal`; keep accessible labels (`New todo`, `Delete <title>`) stable since tests query by them.
