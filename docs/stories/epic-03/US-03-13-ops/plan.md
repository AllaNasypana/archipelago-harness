---
artifact_type: implementation_plan
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-04T15:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-13-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/spec-review.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
---

# US-03-13-ops: Plan

## Approach

One file changes: `docs/runbooks/keyboard-verification.md` (no app code, infra/AGENTS.md Scope). The
implementor extends it in place in its table style (ID, Mark, Width, Action, Expected): header, §1, §3,
§4, §5 (four groups and the re-run list), §6. The spec holds every row's binding expected text (spec →
Rows), so the plan does not repeat it: it fixes the edits per section and answers spec-review F1..F6.
The empty results template goes into `implementation.md`; the owner fills it before `REVIEW`. Only the
two files are formatted. Nothing is fixed here (AC-4).

## Changes

| #   | File                                                           | What and why                                                   | AC         |
| --- | -------------------------------------------------------------- | -------------------------------------------------------------- | ---------- |
| 1   | `docs/runbooks/keyboard-verification.md` (modify)              | Header "Rules:" and §1 columns / smoke rows / scope (A1 below) | AC-1       |
| 2   | same, §3                                                       | P-3..P-7 (A2 below)                                            | AC-5       |
| 3   | same, §4                                                       | Convention, control names, focus, run rules (A3 below)         | AC-5, AC-2 |
| 4   | same, §5 group GF                                              | GF-1..GF-15 as spec Rows                                       | AC-2       |
| 5   | same, §5 group GL                                              | GL-1..GL-10 as spec Rows                                       | AC-3       |
| 6   | same, §5 group GD                                              | GD-1..GD-12 as spec Rows, fixed order (F2)                     | AC-3       |
| 7   | same, §5 group GP                                              | GP-1..GP-4 as spec Rows                                        | AC-3       |
| 8   | same, §5 Re-run list; V-1 and V-2 cells                        | Re-run table by ID; V-1, V-2 edited in place (A8 below)        | AC-1       |
| 9   | same, §6                                                       | Template with the new groups (A9 below)                        | AC-1, AC-4 |
| 10  | `docs/stories/epic-03/US-03-13-ops/implementation.md` (create) | Empty results template and the setup record (A10 below)        | AC-1, AC-4 |

Details per row (one fact once):

- **A1 (§1, header).** "Rules:" adds FR-019, FR-020, FR-049, D-03-26. "US-03-13-ops adds Goal sections to it" goes past tense. Purpose adds the Goal screens. Smoke rows become T-1, V-1, M-10, F-1, D-2, D-3 plus GL-1, GD-1, GF-1, GD-6, GD-7 (eleven); the words "six" and "the six smoke rows" change to the count. Add the scope line: this pass runs the Goal groups and re-runs M-4, M-5, M-9, D-7c, V-1, V-2; other rows keep the 2026-12-02 results (C1); of the re-runs only V-1 runs in Safari-default. The Marks paragraph already says paths are "under `apps/web/src`", which covers GF-15's `components/ui/` spec (F6).
- **A2 (§3).** P-3..P-7 as spec Data, mark `B`, width `-`; one sentence before the table: made once before archiving the parent; a failed P row makes dependants `not run`. P-3 gives G-Active a past Deadline if the form accepts one (F3), else GD-1 records the Overdue badge `not run`, reason "no past Deadline can be entered", who "a later pass". P-4 is owner-only: `pnpm db:psql`, the `SELECT` then `UPDATE app.goals SET progress = 100`; `app.goals.progress` exists (`schema.prisma`, model Goal, `@@map("goals")`), so the spec's open point on P-4 is closed. The id is never recorded (R15).
- **A3 (§4).** Convention (C4): reach the page by keyboard (Enter on a link, or load the URL and Tab from the address bar); never click the page before a Tab row. Add the Goal control names (en) from spec Conventions. Visible focus: the `field-focus` border also applies to Deadline and the three selects (R16). Sticky-header rows use a window about 500 px high; width 1280 unless a row says otherwise. Two run rules, below (F1, F2).
- **A8.** Re-run: a table of ID and "see group M / D / V" plus the added sentence in V-1 and V-2 ("the Goals section's controls follow the page actions (GP-1)"); no row is copied. T-1 and every other EPIC-02 row stay as recorded.
- **A9 (§6).** Groups M, F, T, V, D, N, GF, GL, GD, GP, Re-run. The Re-run line sits beside the unchanged 2026-12-02 results of US-00-18-ops. Safari-default has lines for GF, GL, GD and the V-1 re-run only. Words-required landings add GF-1 date parts, GF-7, GL-2, GL-5, GL-6, GD-8, GD-9. Not met list notes a Firefox Ctrl+Enter miss as "listed under F-6". Not run list carries the Windows line of spec §6. Add the line "No Goal row runs at 320 px; the US-03-04-web 320 px hand-off is not checked by this pass" (F5). No screenshot, credential, hostname or UUID (R19).
- **A10.** `implementation.md`: front matter, a short Done list (files, `grep -c` counts, prettier result), then the §6 template copied with every field empty and the Windows `not run` line pre-filled.
- **Marks per row (rows 4..7).** `C` with their spec: GF-3, GF-4, GF-5, GF-15 (`create-goal-form`, `edit-goal-form`, `goal-fields`, `unsaved-changes-dialog`), GL-8 (`goal-table`), GD-5, GD-7 (`archive-goal-dialog`, `complete-goal-dialog`, `goal-state-actions`); all else `B`. GF-7 is `n/a` in the Edit run (no select). GL-5 and GL-6 are never `not met` except a lost focus (GL-5). GD-8 reads as D-4 (F4): a landing other than the `h1` is `not met`, layer `web`; the look of the focused title is only recorded. GD-12 keeps a sticky-header check (a page, not a dialog).
- **F1 (submit runs).** Create submits (GF-6, GF-8 twice, GF-9) create a Goal in Alpha named `Run-<browser>-<n>`; never under Delta or Gamma. Edit submits use G-Active with its name unchanged. GP-1 and GL rows follow the Goals List order, throw-away Goals included.
- **F2 (GD order).** G-Active: GD-1, GD-5..GD-7, Archive confirm (GD-8), Restore (GD-9). G-Full: GD-2, Complete confirm (GD-8), GD-3 on the Completed Goal, Reopen (GD-9). G-Archived: GD-4, Restore (GD-9), Archive again. GD-10 on G-Gamma, GD-11 on G-Both. Each ends in the starting state.

## Impact

- No app code, schema, workflow or `.env` change. Existing rows M-1..N-8 keep text, marks and results except: V-1 and V-2 expected cells, the columns and smoke-row sentences, the intro tense (#1, #8). US-00-18-ops `implementation.md` is untouched.
- Existing tests: none cover the runbook; no `update` rows.
- Promotion at `HUMAN_ACCEPTANCE` (not here): the §4 convention and "a pass re-runs the rows a later fix changed" go to infra/AGENTS.md → Manual verification (R18). The implementor does not edit an AGENTS.md.
- P-4's `UPDATE` is the owner's, on the local dev database; the pass itself is the owner's, not an agent's.

## Patterns

| §     | Topic                         | How the plan follows it (Changes #)                                                                |
| ----- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| infra | Runbooks                      | One file, English; each row has action and expected; "if it differs" stays in §1: #1..#9           |
| infra | Manual verification, Recorded | Steps only in the runbook, empty template in `implementation.md`, by exception: #9, #10            |
| infra | Secrets, evidence             | P-4 records no id; no hostname, credential, UUID, screenshot: #2, #9                               |
| 09a   | Interactive elements          | Ring vs `field-focus`, links and actions only as Tab stops, disabled Restore focusable: #3, #5, #6 |
| 10a   | Form primitives               | GF-3..GF-9 expect the Enter rule and Cancel then Submit; GD-9 expects `keepFocus`: #4, #6          |
| 12    | Tests                         | The pass proves real Tab order, Back, key repeat; `B` rows run in every full column: #4..#7        |

## Migration

None: no Prisma change, no migration. P-4 is a manual `UPDATE` on the local database, run by the owner.

## Decisions

- No new tool, script or CI job. A seed script for P-3..P-7 was rejected: the spec fixes the P rows as UI steps, and a script would be a second source of the data.
- Re-run rows are referenced, not copied: one expected text per row.
- No ADR needed; no Next.js API is relied on.

## AC → test matrix

Checks of a runbook; a manual row is `not met` in `tests.md` until the owner enters evidence.

| AC   | Test level | Check                                                               | Cases                                                                                                      |
| ---- | ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| AC-1 | command    | `grep` the runbook                                                  | M-4, M-5, M-9, D-7c, V-1, V-2 present; V-1 and V-2 hold "GP-1"; §1 lists eleven smoke rows                 |
| AC-1 | manual     | `implementation.md` group lines, four columns                       | Versions of three browsers; Safari on and default; Re-run beside 2026-12-02 results; none wholly `not run` |
| AC-2 | command    | `grep -c "^\| GF-"` on the runbook                                  | 15 rows; GF-8 holds "F-6"; GF-11..GF-14 present; GF-6 names Deadline then Submit                           |
| AC-2 | manual     | `implementation.md` GF lines                                        | Create, Create from a Project, Edit recorded; GF-1 date parts, GF-7 in words; F-6 miss listed              |
| AC-3 | command    | `grep -c` for `GL-`, `GD-`, `GP-`                                   | 10, 12, 4 rows; GL-5 says macOS; Windows `not run` line present                                            |
| AC-3 | manual     | `implementation.md` GL, GD, GP lines                                | Every state, both dialogs, Restore, Reopen; GL-5 per browser; Windows reason and who                       |
| AC-4 | command    | `grep` the template                                                 | Not met list: ID, row, column, page and width, defect, owning layer; Not run list: reason, who             |
| AC-4 | manual     | REVIEW reads the Not met list                                       | Each `not met` names defect and layer, routed by backlog amend, none fixed here                            |
| AC-5 | command    | `grep -c "^\| P-"`, `grep "never click the page"`                   | P-3..P-7 present; P-4 holds `UPDATE app.goals`; §4 holds the convention                                    |
| AC-5 | command    | `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | exit 0                                                                                                     |
| AC-5 | manual     | `implementation.md` setup note                                      | G-Full shows 100%; G-Gamma Active under archived Gamma; G-Both both archived; no id recorded               |

## Checks

REVIEW runs, beyond the baseline:

- `test -f` for each cited `C` spec under `apps/web/src` (all exist at `7f6798f`).
- The two prettier checks (runbook, `implementation.md`) and the per-group `grep -c` counts 15, 10, 12, 4, plus P-3..P-7.
- `git diff --stat`: only the runbook and `implementation.md`; no `apps/`, `packages/` or Prisma file.
- A manual row without owner-entered evidence is `not met` and blocks (stage-contract → Manual checks).
