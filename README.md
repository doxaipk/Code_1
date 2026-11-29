# Code_1: Engineering Calculator

A **pnpm + TypeScript monorepo** for an engineering calculator. A pure math engine
(`@code1/calc-core`, built on [mathjs](https://mathjs.org)) powers both a Fastify API and a
React web UI. The repo also carries its own **Claude Code configuration** (`CLAUDE.md` files
and `.claude/`), so every session and teammate gets the same agents, skills and commands.

## Features

- **Calculator**: expressions with units (`5 kN / 20 mm^2 to MPa`), trig in degrees or
  radians, factorial (`5!` or `factorial(5)`), variables such as `ans`.
- **Number formats**: auto, fixed, scientific, engineering (SI prefixes, e.g. `4.7 k`), hex,
  binary, octal, with configurable precision.
- **Unit conversion**: by category (length, pressure, energy, ...).
- **Formula library**: solve common engineering equations with inputs in any compatible unit:
  - Electrical: Ohm's law (`ohms-law`), voltage divider (`voltage-divider`), RC time constant
    (`rc-time-constant`)
  - Mechanical: stress/strain (`stress-strain`), simply supported beam with center load
    (`beam-center-load`)
  - Fluids: Reynolds number (`reynolds-number`)

## Layout

| Path | Package | What it is |
| --- | --- | --- |
| `packages/shared` | `@code1/shared` | Zod schemas and types: the evaluate/convert/formula contract |
| `packages/calc-core` | `@code1/calc-core` | Pure engine: evaluate, units, formatting, formula registry |
| `apps/api` | `@code1/api` | Fastify REST API over calc-core, port 3001 |
| `apps/web` | `@code1/web` | React + Vite UI (Calculator / Units / Formulas tabs), port 5173; computes in the browser via calc-core |
| `CLAUDE.md`, `*/CLAUDE.md` | n/a | Project memory for Claude Code |
| `.claude/` | n/a | Shared settings, subagents, skills and slash commands |

Build order: `shared` → `calc-core` → `api` / `web` (`pnpm build` handles it).

## Getting started

Requires Node 22+ and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm build      # shared, then calc-core, then the apps
pnpm dev        # API on :3001 + web on :5173
pnpm test
pnpm typecheck
```

Run a single package with a filter, e.g. `pnpm --filter @code1/calc-core test`.

## Live web app

The web app is deployed to GitHub Pages at **https://doxaipk.github.io/Code_1/** by
`.github/workflows/pages.yml` on every push to `main` (it can also be run by hand from the Actions
tab). The build sets `BASE_PATH=/Code_1/` so assets load from the repo sub-path. One-time setup:
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

## API

User errors (bad expression, unknown unit, invalid input) return `400 { "error": "..." }`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/api/health` | none | `{"status":"ok"}` |
| POST | `/api/evaluate` | `{ expr, angle?, format?, scope? }` | `EvaluateResult` (`value`, `unit`, `display`) |
| POST | `/api/convert` | `{ value, from, to, format? }` | `ConvertResult` |
| GET | `/api/units` | none | `UnitCategory[]` |
| GET | `/api/formulas` | none | `FormulaDef[]` |
| POST | `/api/formulas/:id/solve` | `{ inputs: { key: { value, unit? } }, format? }` | `{ outputs }` |

```bash
curl -s localhost:3001/api/evaluate -H 'content-type: application/json' \
  -d '{"expr":"sin(30)","angle":"deg"}'
curl -s localhost:3001/api/convert -H 'content-type: application/json' \
  -d '{"value":1,"from":"inch","to":"mm"}'
curl -s localhost:3001/api/formulas/ohms-law/solve -H 'content-type: application/json' \
  -d '{"inputs":{"I":{"value":2,"unit":"A"},"R":{"value":5,"unit":"ohm"}}}'
```

## Claude Code setup

- `CLAUDE.md`: repo map, commands and conventions (per-package `CLAUDE.md` files add detail).
- `.claude/settings.json`: shared permissions (pnpm/git read commands allowed, `.env` reads
  denied). Personal overrides go in `.claude/settings.local.json` (gitignored).
- `.claude/agents/`: `calc-core` (engine), `api-dev` (HTTP layer), `web-dev` (UI) and
  `reviewer` (read-only) subagents.
- `.claude/skills/add-formula/`: add an engineering formula end to end.
- `.claude/skills/new-package/`: add a workspace package.
- `.claude/commands/test-all.md`: `/test-all` builds and tests everything.
