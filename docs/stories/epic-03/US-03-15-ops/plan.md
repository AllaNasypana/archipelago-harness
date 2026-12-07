---
artifact_type: implementation_plan
story: US-03-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T09:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec-review.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
---

# US-03-15-ops: Plan

## Approach

One file changes: `docs/runbooks/keyboard-verification.md` (docs only; infra/AGENTS.md Scope). The
binding texts are in spec → "Row texts", "Runbook edits" and "New section"; the implementor copies
them into the runbook's table style and does not rephrase them, so the plan fixes only where each
edit lands and how the spec-review notes (F5-F7) are answered. The empty results template goes into
`implementation.md`; the owner fills it before `REVIEW` (spec → Steps 2-4). Only the runbook is
formatted. Nothing is fixed here (AC-4).

## Changes

| #   | File                                                           | What and why                                                                                                                    | AC         |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `docs/runbooks/keyboard-verification.md` (modify) header       | Rules line adds D-03-36, D-03-37, D-03-40; intro adds US-03-15-ops beside US-03-13-ops (A1)                                     | AC-1, AC-2 |
| 2   | same, §1                                                       | Add "Scope of the US-03-15-ops pass" paragraph after the US-03-13-ops one (A2)                                                  | AC-3       |
| 3   | same, §5 GF heading note                                       | Note: project run has a locked Project; `Rerun-<browser>-<n>` names, Alpha only (A3)                                            | AC-2, AC-3 |
| 4   | same, §5 rows GF-1, GF-2, GF-3, GF-11                          | Replace Expected per spec Row texts; Action, Mark, Width unchanged (GF-3 stays `C`)                                             | AC-1, AC-2 |
| 5   | same, §5 row GF-7                                              | Replace Action and Expected with the spec's steps (1) (2) (3) inline; drop the "browser behaviour is never `not met`" text (A4) | AC-1       |
| 6   | same, §5 row GL-4                                              | Replace Action and Expected per spec (two steps, three observations); GL-5 untouched (A4)                                       | AC-2       |
| 7   | same, §5 row GP-2                                              | Replace Expected per spec                                                                                                       | AC-1       |
| 8   | same, §5 after "Re-run (US-03-13-ops)"                         | New section "Re-run (US-03-15-ops)": rule sentence, the five-row table, the two `n/a` reasons (A5)                              | AC-2, AC-3 |
| 9   | same, §6 item 2                                                | Add the US-03-15-ops sentence per spec Runbook edits; items 3, 4 unchanged (A6)                                                 | AC-3, AC-4 |
| 10  | `docs/stories/epic-03/US-03-15-ops/implementation.md` (create) | Front matter, short Done list (grep counts, prettier result), empty results template of spec → Results (A7)                     | AC-3, AC-4 |

Details (one fact once):

- **A1.** Only the Rules sentence and the one intro sentence change. No new row IDs, marks as in spec.
- **A2.** Names the seven rows (GF-1, GF-2, GF-3, GF-7, GF-11, GL-4, GP-2), GF-1 also in Safari-default,
  and the kept results ("2026-12-04 of US-03-13-ops", "2026-12-02 of US-00-18-ops"). The smoke-row
  list is unchanged (GF-1 is already one).
- **A3.** The GF heading text "Create Goal from Alpha's Project Details" stays; the note is extended, not
  replaced, so `Run-<browser>-<n>` remains for the earlier runs.
- **A4.** Table cells stay one line per row, steps inline as `(1) ... (2) ... (3) ...`. Wording follows
  spec-review non-blocking fixes: F6 "the Goals shown" / "the options list" (never bare "list"); F7 add
  "options list not opened on Enter in Chrome or Firefox" to the `not met` sentence of GF-7 and GL-4
  (layer `web`). Both refine the spec without changing a decision.
- **A5.** Same table form as "Re-run (US-03-13-ops)": columns Group, Rows (runs), Chrome, Firefox,
  Safari-on, Safari-default, five rows as in spec. Reasons: GF-3 is `C`, proved by
  `create-goal-form.spec.tsx` (D-03-09 (6), R12); Safari-default runs smoke rows only (D-03-09 (2)).
- **A6.** One sentence: group lines GF, GL, GP per column, Safari-default GF only; GF-7 and GL-4 lines
  answer the three observations per browser; GF-1 line gives the project run's Tab order; lines sit beside
  the kept results of Results item 3.
- **A7.** Template = spec "Results" items 1-6 with every field empty; the kept F-6 and GL-5-Windows lines
  pre-filled as in US-03-13-ops `implementation.md`. Copy that file's shape, not its results.

## Impact

- Existing code and tests: none touched (no `apps/*`, `packages/*`, Prisma, CI). No existing test expectation changes.
- The runbook rows keep IDs, marks and widths, so every reference by ID (US-03-13-ops results, backlog) stays valid.
- GL-5, every other row, and the EPIC-02 groups stay byte-identical (checked by diff, below).
- Not touched, noted for the owner before `EPIC_REVIEW`: `docs/design/README.md` drift (spec Out of scope).

## Patterns

| §                                   | Topic                              | How the plan follows it                                                                                                                                                                                     |
| ----------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| infra/AGENTS.md Manual verification | recorded pass, later pass          | Only changed runs re-run; results by exception in `implementation.md`; a `not met` goes to a web story: #5, #8, #10                                                                                         |
| infra/AGENTS.md Scope               | no app code                        | Changes list the runbook and story files only: #1-#10                                                                                                                                                       |
| web 09a, 10a, 12                    | interactive elements, forms, tests | Read for the expected behaviour only (select stays native, 10a; keyboard pass checks new focusable controls, 12). No web file is changed; the D-03-38 select gets no new row (C4, spec Out of scope): #4-#7 |

## Migration

None.

## Decisions

- No library, tool or Next.js API is introduced; no ADR needed.
- Automated browser tests stay unapproved (D-03-01 item 6), so AC-3 and AC-4 are manual checks.
- Edit in place with the Edit tool, one row per call, then prettier on the runbook only: a table
  reformat will widen the pipes of the whole table, which is expected.

## AC → test matrix

| AC   | Level  | Check                                                                                            | Cases                                                                                                                                                                                                                                                                                                                                                                 |
| ---- | ------ | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | script | `grep` on `docs/runbooks/keyboard-verification.md`                                               | GF-1 "not a Tab stop"; GP-2 "Delta shown as text"; GF-7 "Escape", "hold Enter", "other than the shown one", "Cmd+Enter (run 2)", "Safari", "reopen"; Rules line has D-03-36, D-03-37, D-03-40; "preselected and changeable" absent; "browser behaviour is never" absent (F5: strings match row text)                                                                  |
| AC-2 | script | `grep` and `git diff`; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`       | GF-2, GF-3 ("Priority group"), GF-11, GL-4 ("Escape", "other than the shown one") updated; heading "Re-run (US-03-15-ops)" present; GL-5 row identical to `git show HEAD:` (empty diff); prettier exit 0                                                                                                                                                              |
| AC-3 | manual | Owner runs "Re-run (US-03-15-ops)" per spec Steps 2-4; evidence = results in `implementation.md` | Header (date, owner, versions, dev-tools Tab stop); one observed line per group GF, GL, GP and column; GF-7 and GL-4 yes/no per browser (opened on Enter, held Enter reopened, choice reopened); GF-1 Safari-default line; kept-results line naming US-03-13-ops 2026-12-04 and US-00-18-ops 2026-12-02. `tests.md` row recorded `not met` until the owner records it |
| AC-4 | manual | Review of `implementation.md` and `git diff --stat`                                              | Each `not met` has defect and layer `web` on its own line (or "none"); the diff touches only the runbook and this story's files                                                                                                                                                                                                                                       |

## Checks

- `git diff --stat` shows only `docs/runbooks/keyboard-verification.md` and `docs/stories/epic-03/US-03-15-ops/*` (harness files aside).
- `git diff HEAD -- docs/runbooks/keyboard-verification.md` shows no hunk in GL-5, GF-4..GF-6, GF-8..GF-10, GF-12..GF-15, GL-1..GL-3, GL-6..GL-10 and the EPIC-02 groups.
- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` exits 0.
- REVIEW reads the owner's results in `implementation.md`; with none, AC-3 and AC-4 are `not met` (stage-contract → Manual checks).
