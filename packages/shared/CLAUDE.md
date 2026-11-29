# @code1/shared

Contract for the whole repo: zod schemas and types used by calc-core, api and web.

- Requests are zod schemas with inferred types: `EvaluateRequestSchema`, `ConvertRequestSchema`,
  `FormulaSolveRequestSchema`, plus `FormatOptionsSchema`, `AngleModeSchema`, `NumberFormatSchema`.
  The API validates bodies with these; defaults (e.g. `angle: "rad"`, `format: "auto"`) live here.
- Results and metadata are plain interfaces: `EvaluateResult`, `ConvertResult`, `UnitCategory`,
  `FormulaDef`, `FormulaField`, `FormulaSolveResult`, `ApiError`.
- New formula categories: extend the `FormulaDef["category"]` union here first.
- Types only: no math, unit logic or formatting (that belongs in `@code1/calc-core`).
- Runtime deps: `zod` only. No Node- or browser-specific code.
- Export everything from `src/index.ts`; schema-backed types are `z.infer<...>`, never hand-written.
- Consumers import from `dist/`, so rebuild after edits: `pnpm --filter @code1/shared build`.
- A contract change must update calc-core, api and web (and their tests) in the same change,
  then run `pnpm build && pnpm typecheck && pnpm test` from the root.
- Prefer additive changes (new optional fields) over renames/removals.
