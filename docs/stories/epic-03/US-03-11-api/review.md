---
artifact_type: review
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:01:23Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-11-api — Review

## Verdict

PASS. Every check passes and every spec AC has a passing test. The diff matches spec and plan, and there are no blocking findings.

## Checks

Run from the repo root, base `ca319d6`.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` (1st run) | 2 | only `@archipelago/web#lint` failed: `Cannot find module 'eslint-module-utils/resolve'` (local `node_modules` link; no web file changed) |
| `pnpm install --frozen-lockfile` (repair + lockfile check) | 0 | "Lockfile is up to date"; `git status --porcelain` identical before/after |
| `pnpm turbo run lint typecheck test build` (rerun) | 0 | 12/12 tasks; api 100 files, web 387 files passed; api lint 0 errors |
| `pnpm --filter @archipelago/api test:int` | 0 | 56 files, 534 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 34 files, 655 passed (`cleanIdentity` clears the new rows) |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | no drift in `packages/api-client` |
| `grep -rn temporal-polyfill apps/api/src apps/api/test` (plan) | 0 | only `src/modules/weeks/domain/week.ts:1` |

Test hashes: 13 of 14 files match `tests.md`. `workspace-time-zones-migration.int-spec.ts` differs and is listed under implementation.md → Test repairs. The repair changes the FK-target query from `regclass::text` to a `pg_namespace` join, and the expected `app.workspaces` is unchanged. It is technical only.

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| 1 | `account-registration.spec.ts` (`timeZone`, UTC fallback); `register-account.spec.ts` (call order, args); `register-account.int-spec.ts` "US-03-11-api AC-1" (Kyiv, Tokyo Sunday 23:00 → previous Monday, `Foo/Bar` and missing → UTC) | yes |
| 2 | `google-sign-in.spec.ts`; `continue-with-google.spec.ts` (create calls once, known sub and link do not); `continue-with-google.int-spec.ts` (rows; sign-in and link add no row) | yes |
| 3 | both registration int-specs, all-or-nothing `it.each`: new "timezone history" step on the real adapter (pattern 03), and the outbox step with `workspace_time_zones` in `rowCounts` | yes |
| 4 | `workspace-time-zones-migration.int-spec.ts` (pg_temp run of the committed SQL; every week = vector Monday = `weekContaining`; ownerless Workspace gets no row; `Mars/Olympus` rejects; columns, FK RESTRICT, unique, check); `prisma-time-zone-history-repository.int-spec.ts` | yes |
| 5 | `week.spec.ts` (12 vectors through both functions); `week-calendar.spec.ts` (FakeClock, in-memory repository) | yes |
| 6 | `week.spec.ts`: two entries east and west, including the F1/F2 instants; unstarted entry ignored; input order irrelevant | yes |
| 7 | `week.spec.ts`, `week-calendar.spec.ts`: empty, 1 ms before start, constant message with no ID or zone | yes |
| 8 | lint proof in implementation.md (four bad imports fail; real tree passes). Diff check: `contracts/index.ts` exports only `WeekCalendar`; no `Temporal` type in a contract, Prisma code or other module; no week row, finalized state, lock or other operation | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| N1 | non-blocking | Correctness | `apps/api/prisma/schema.prisma:179` | Plan #9 names the back-relation `workspaceTimeZones`, but the code uses `timeZones`. The deviation is not listed under implementation.md → Deviations. The field is schema-only, so behaviour is unaffected. | None needed. Note it for the record. |
| N2 | non-blocking | Boundaries | `apps/api/.oxlintrc.json` (weeks overrides) | The depth regexes catch `../goals` and `../../goals`, but not a detour such as `../../modules/goals/…` from `weeks.module.ts` or `../../../modules/…` from a layer file. Nobody writes imports that way today, and plan D2 records the constraint. | Optional later: add `modules/` patterns, e.g. `^(\.\./)+modules/(?!weeks/)`. |
| N3 | non-blocking | Contract | `pnpm-lock.yaml` | Besides `temporal-polyfill`, `pnpm add` re-resolved the `prisma` / `@prisma/client` peer strings in `apps/api` (they gained `@types/react-dom`). Same versions, and the frozen install accepts the lockfile. | None. |

Boundaries hold:
- Only `weeks/domain` imports `temporal-polyfill` (explicit `{ Temporal }`, no `/global`, no `Temporal.Now`). `weeks` imports only `src/common` and `src/infrastructure`.
- The workflow imports only `weeks/contracts` and its module class, and calls `startHistory` inside the existing `unitOfWork.run` (pattern 01).
- The `date` column is raw SQL only (pattern 06), and the model has the `Record` suffix and `@@map`.
- The migration is additive plus the D-03-32 backfill. `users.created_at` is `timestamptz`, so `AT TIME ZONE` yields local wall time as intended.

Security: there is no endpoint and no log call. The invariant-breach message is constant (C1). There is no authorization surface of its own (R2), and nothing on AGENTS.md §7's never-log list is touched.

## Promote

- **P1** — `docs/architecture/module-map.md`, Backend modules, replace the `weeks` row:
  `| \`weeks\` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace and "today"; EPIC-04 adds the rest) | delivered | EPIC-03, 04 | ADR-014, ADR-017, D-03-03 |`
- **P2** — `docs/architecture/module-map.md`, Workflows, replace the `registration` row:
  `| \`registration\` | User + personal Workspace + OWNER Membership + first timezone history entry (\`weeks\`) + outbox event; the same for a new Google account | delivered | EPIC-01 | BR-001, D-01-27, ADR-014 |`
- **P3** — `apps/api/docs/api-patterns.md` §4, change two rows' "First needed by" cells:
  - Week: `timezone history and "today": done (US-03-11-api); week rows, finalized state, lock: EPIC-04, first api story`.
  - Date library: `done (US-03-11-api)`.
- **P4** — `apps/api/docs/patterns/06-persistence-logging.md`, append:
  `- ADR-017's boundary is enforced by oxlint \`no-restricted-imports\` in \`apps/api/.oxlintrc.json\`: \`temporal-polyfill\` is banned at the root, and \`src/modules/weeks/**\` overrides ban relative imports of other modules by depth (\`../x\` at module root, \`../../x\` in a layer folder). An override replaces the rule's options, so each override restates every pattern. \`weeks\` keeps one folder level per layer; a deeper folder extends the rule (US-03-11-api).`

## For the human

- **Look at:**
  - `migration.sql`, the backfill `INSERT`. It is the one-time ADR-017 exception per D-03-32.
  - `domain/week.ts` `todayOf`: the latest entry start ≤ now wins (D-03-33).
  - The two workflow files: `startHistory` runs between `createPersonal` and `enqueue`.
- **Deploy:**
  - Apply the migration to the dev `archipelago` database after acceptance. Implementation used `--create-only`; only the test DB is migrated.
  - In production, ship the migration and the code together. A Workspace registered by old code after the migration would have no entry, and its "today" would return `500`. The repair is in plan → Impact.
- **Residual risk:** the backfill uses PostgreSQL's tzdata and the runtime uses Node's ICU. The int test proves they agree on the vectors. Every existing `users.time_zone` passed `Intl` at registration.
- **Environment:** the first `turbo` run failed on a local `node_modules` link for web ESLint. `pnpm install --frozen-lockfile` repaired it, and no tracked file changed. CI does a clean install, so this does not affect it.
- **Follow-up:** US-03-12-api consumes `WeekCalendar.today`. N2 can be tightened whenever `weeks` grows.
