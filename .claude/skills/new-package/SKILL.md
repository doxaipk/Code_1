---
name: new-package
description: Add a new workspace package (library under packages/ or app under apps/) to this pnpm monorepo with the repo's naming, tsconfig, scripts and CLAUDE.md conventions. Use when asked to create, scaffold or add a new package, library or app.
---

# Add a new workspace package

Libraries go in `packages/<name>`, runnable apps in `apps/<name>`. Both globs are already in
`pnpm-workspace.yaml`. Use `packages/shared` (types only) or `packages/calc-core` (library
with deps and vitest tests) as the reference implementation. Keep math in calc-core rather
than starting a new math package unless asked.

## Steps

1. **Create the directory** `packages/<name>/` (or `apps/<name>/`) with `src/index.ts`.

2. **package.json**, named `@code1/<name>`:
   ```json
   {
     "name": "@code1/<name>",
     "version": "0.1.0",
     "private": true,
     "type": "module",
     "main": "./dist/index.js",
     "types": "./dist/index.d.ts",
     "exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" } },
     "scripts": {
       "build": "tsc -p tsconfig.json",
       "typecheck": "tsc -p tsconfig.json --noEmit",
       "test": "vitest run"
     },
     "dependencies": { "@code1/shared": "workspace:*" },
     "devDependencies": { "typescript": "^5.6.3", "vitest": "^2.1.0" }
   }
   ```
   - Every package must define `build`, `typecheck` and `test` (root scripts run them with
     `pnpm -r`). If there are no tests yet, use `"test": "echo \"no tests in <name>\""`.
   - Internal deps always use `workspace:*`. Only add `@code1/shared` if it is actually used.
   - Match dependency versions already used elsewhere in the repo.

3. **tsconfig.json** extending the base:
   ```json
   {
     "extends": "../../tsconfig.base.json",
     "compilerOptions": { "outDir": "dist", "rootDir": "src" },
     "include": ["src"]
   }
   ```
   Apps may add options (e.g. `"jsx": "react-jsx"`, DOM libs) but must still extend the base.

4. **CLAUDE.md** in the package (10-15 lines): purpose, what it exports or serves, its
   commands (`pnpm --filter @code1/<name> ...`), and package-specific rules.

5. **Wire up consumers**: add `"@code1/<name>": "workspace:*"` to any package that imports it.

6. **Update the root CLAUDE.md** layout section with a one-line entry for the new package.

7. **Verify** from the repo root:
   ```sh
   pnpm install && pnpm build && pnpm typecheck && pnpm test
   ```
   `pnpm -r build` builds in dependency order, so the new package must build cleanly before
   its dependents. Fix any failure before reporting done.
