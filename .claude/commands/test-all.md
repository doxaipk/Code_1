---
description: Build all workspace packages, run all tests, and summarize any failures
allowed-tools: Bash(pnpm build), Bash(pnpm test), Bash(pnpm -r:*), Bash(pnpm --filter:*), Read, Grep, Glob
---

Run the full verification for this monorepo from the repo root.

1. Run `pnpm build`. If it fails, stop and report: which package failed, the first error
   (file:line and message), and the likely cause. Do not run tests on a failed build.
2. Run `pnpm test`.
3. Summarize:
   - One line per package: pass/fail and test counts where available.
   - For each failing test: package, test file and name, the assertion or error message, and
     a one-line guess at the cause (read the relevant source if it is not obvious).
   - If everything passes, say so in one line.

Do not modify any files; this command only reports. $ARGUMENTS
