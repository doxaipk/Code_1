# @code1/shared

API contract for the whole repo: zod schemas and inferred types (`Todo`, `CreateTodo`, `UpdateTodo`).

- Export everything from `src/index.ts`; types are `z.infer<typeof Schema>`, never hand-written.
- Runtime deps: `zod` only. No Node- or browser-specific code (used by both api and web).
- Consumers import from `dist/`, so rebuild after edits: `pnpm --filter @code1/shared build`.
- A schema change is a contract change: update `apps/api` and `apps/web` (and their tests) in
  the same change, then run `pnpm build && pnpm test` from the root.
- Prefer additive changes (new optional fields) over renames/removals.
