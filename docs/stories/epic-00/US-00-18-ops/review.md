---
artifact_type: review
story: US-00-18-ops
layer: ops
version: 7
status: APPROVED
updated_at: 2026-12-02T20:07:27Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/tests.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-18-ops/implementation.md, version: 11 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS: the `turbo.json` change matches spec v8 AC-6, and I reproduced it. A cached web build replayed
while `next dev` was running, and the dev server still answered 200. The runbook and the owner's
record are unchanged since review v6. The 15 `not met` lines (7 rows, layer `web`) go to a backlog
amend (AC-5).

Previous findings (v6), all non-blocking: R1 to R4 are still open and carried below unchanged. The
spec v8 round did not touch them.

## Checks

| Command                                          | Exit | Result                                                                                                                                                                                            |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                                                                                                                         |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                                         |
| `pnpm format:check`                              | 0    | all matched files formatted                                                                                                                                                                       |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 successful, 3 cached; web 4191 tests (279 files), api 1505 (82 files)                                                                                                                       |
| AC-6 (MC-6), made by me alongside the run above  | -    | `next dev` already running: `curl …/en/login` gave 200 before. `@archipelago/web:build: cache hit, replaying logs 6cf5977c2198fbd4`. 200 after. Manifest: 0 `.next/dev/` of 2880 `.next/` entries |
| `apps/web/.next/dev` exists                      | 0    | yes, so the exclusion has something to exclude                                                                                                                                                    |
| CMD-14 `node -e` deep-equal of build `outputs`   | -    | `true`                                                                                                                                                                                            |
| CMD-1 / plan prettier on 3 changed files         | 0    | formatted                                                                                                                                                                                         |
| CMD-3, CMD-6, CMD-9 greps                        | 1    | no match (expected)                                                                                                                                                                               |
| CMD-5 marks, CMD-8 row IDs                       | -    | no miss; F-7 mark `n/a`                                                                                                                                                                           |
| `git diff --name-only 295a301` outside `docs/`   | -    | `turbo.json` only                                                                                                                                                                                 |

The archive could not be listed with `tar` here: there is no `zstd`, and bsdtar returned nothing. I
used the manifest instead, as the plan Decisions allow.

## AC coverage

| AC   | Test                   | Passing                                                                                                |
| ---- | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| AC-1 | MC-1, CMD-3 to CMD-11  | yes: header complete, observations recorded, no browser wholly `not run`                               |
| AC-2 | MC-2, M lines          | recorded, as the AC asks; result `not met`: M-4, M-5, M-9                                              |
| AC-3 | MC-3, F lines          | recorded; result `not met`: F-6 in Firefox                                                             |
| AC-4 | MC-4, T, V, D, N lines | recorded; D-4, D-5, D-6b, N-4, T-2 described in words; result `not met`: D-7c, and T-1, V-1 in Firefox |
| AC-5 | MC-5, exception lists  | yes: all 15 lines have row, column, page, width, defect and layer; nothing is fixed here               |
| AC-6 | MC-6, CMD-14           | yes: implementor's evidence, reproduced by me (Checks)                                                 |

## Findings

| #   | Severity     | Part        | File:line                      | Finding                                                                                                                                                                                                                                    | Fix                                                                                                                                                  |
| --- | ------------ | ----------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | non-blocking | Ops         | implementation.md Not met      | M-4, M-5, M-9 and D-7c may share one cause (`use-locale-toggle.ts`). This is plausible but not established.                                                                                                                                | Amend them as one web story whose first step is to find the cause.                                                                                   |
| R2  | non-blocking | Readability | runbook T-1, V-1               | T-1 does not say how the focus gets to the title, and V-1 names no starting point. The owner clicked the title with the mouse during a keyboard-only pass.                                                                                 | US-03-13-ops states a keyboard start; the web story first repeats the case from a keyboard landing.                                                  |
| R3  | non-blocking | Ops         | implementation.md Not met, F-6 | FR-051 reads "Ctrl+Enter (Cmd+Enter on macOS)", and Cmd+Enter does submit in Firefox, so this row may ask for more than FR-051 does. `form-enter-keydown.ts` accepts both key combinations and its spec passes for both.                   | Keep the row as the owner ruled; the amend settles the rule before any code changes.                                                                 |
| R4  | non-blocking | Ops         | runbook D-7d, N-8              | The cited specs do not prove the whole expected result: no Log out test presses Discard, and the drawer specs prove that the drawer closes, not that the page changes. All three full columns ran both rows, so no result depends on this. | When US-03-13-ops edits the runbook, D-7d also cites `shell-profile-menu.spec.tsx`, and N-8 cites a spec that proves the page change or becomes `B`. |
| R5  | non-blocking | Ops         | implementation.md AC-6, step 5 | The owner's dev server was used and left running, so step 1's `pnpm --filter … dev` start was not made by the implementor. The check is still valid: a running dev server is what AC-6 asks for.                                           | None needed.                                                                                                                                         |

The diff contains no secret, email, URL, credential or cookie, including the AC-6 evidence. The only
non-doc change is the single glob in `turbo.json`. No permission, workflow or CI cache changed, and
`turbo` stays at 2.11.10.

## Promote

These are the owner-prepared texts in `docs/stories/epic-03/decisions.md`. No index line is new.

- P1: `infra/AGENTS.md` → Manual verification: the first item ("Recorded pass") of D-03-09 "Promote", as
  written there. It is longer than five lines, but it is the owner's text, so I reference it rather
  than rewrite it.
- P2: `apps/web/docs/patterns/12-tests.md`: the second item ("Keyboard rules") of D-03-09 "Promote", as
  written there.
- P3: `apps/web/docs/patterns/09a-interactive-elements.md` → Keyboard: D-03-10 "Promote", as written.
  Its sentence on the locale switch also goes to design README → App shell, Header menus. The current
  build breaks this rule in M-4, M-5, M-9 and D-7c; see For the human, item 1.

The `.next/dev` exclusion is not promoted: it is one task's output setting, and its home is
`turbo.json`. No module-map row: the story changes no module or feature.

## For the human

1. **Decide on P3:** promote D-03-10 now as the target rule, or together with the web fix. Root §5
   asks docs to match behaviour; your decision asks for promotion at this acceptance.
2. **Backlog amends, layer `web`:** M-4, M-5, M-9 and D-7c in three columns (R1); T-1 and V-1 in Firefox
   (R2); F-6 in Firefox, after a decision on the rule (R3).
3. **AC-6:** the first `turbo build` after this commit is a cache miss, because the outputs are part
   of the task hash. Older cache entries are no longer replayed. To roll back, revert `turbo.json`.

**Residual notes.** I checked that the results are complete, not that they were observed. Rows
without a remark rest on the `met` of their group line (D-03-09 (4)).
