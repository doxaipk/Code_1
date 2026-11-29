# Code_1

A small **pnpm + TypeScript monorepo**: a Todo app with a shared contract package, a Fastify API and a React web UI. The repo also carries its own **Claude Code configuration** (`CLAUDE.md` files and `.claude/`), so every session and teammate gets the same agents, skills and commands.

## Layout

| Path | Package | What it is |
| --- | --- | --- |
| `packages/shared` | `@code1/shared` | Zod schemas and types (`Todo`, `CreateTodo`, `UpdateTodo`): the API contract |
| `apps/api` | `@code1/api` | Fastify REST API at `/api/todos`, in-memory store, port 3001 |
| `apps/web` | `@code1/web` | React + Vite UI, port 5173, proxies `/api` to the API |
| `CLAUDE.md`, `apps/*/CLAUDE.md` | — | Project memory for Claude Code |
| `.claude/` | — | Shared settings, subagents, skills and slash commands |

## Getting started

Requires Node 22+ and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm build      # builds shared first, then the apps
pnpm dev        # API on :3001 + web on :5173
pnpm test
pnpm typecheck
```

Run a single package with a filter, e.g. `pnpm --filter @code1/api test`.

## Claude Code setup

- `CLAUDE.md`: repo map, commands and conventions (per-package `CLAUDE.md` files add local detail).
- `.claude/settings.json`: shared permissions (pnpm/git read commands allowed, `.env` reads denied). Personal overrides go in `.claude/settings.local.json` (gitignored).
- `.claude/agents/`: `api-dev`, `web-dev`, `reviewer` subagents.
- `.claude/skills/new-package/`: how to add a workspace package.
- `.claude/commands/test-all.md`: `/test-all` builds and tests everything.
