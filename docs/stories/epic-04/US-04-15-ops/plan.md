---
artifact_type: implementation_plan
story: US-04-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-11T09:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
---

# US-04-15-ops — Plan

R = `docs/runbooks/keyboard-verification.md`. Row texts, P rows and the results template are in
`spec.md` ("New rows", "P rows", "Re-run row texts", "Results template"); this plan names where
each goes and settles the spec's Open points and review finding F6. No code, no app file.

## Approach

One file is edited: R (85 KB; wide prettier tables). Edits go in the spec's Steps order, each as
an exact-string replacement or an inserted block, so the unchanged rows stay byte-equal (K-3);
`prettier --write R` last re-aligns the tables. New rows are copied from the spec's lists into
the §5 table format (ID, mark, width, action, expected) with a `###` heading per group, using the
spec's wording, not paraphrase. `implementation.md` is written by IMPLEMENTATION: the empty §6
template with the US-04-15-ops paragraph; the owner fills it before `REVIEW`. The simplest way:
no new file, no script, no tooling; the checks K-1 to K-8 are `grep` / `git` / `prettier`.

## Changes

Order: runbook top to bottom (spec Steps 1 to 6), then `implementation.md`. Row texts are the
spec's, copied verbatim into the §5 table format (ID, mark, width, action, expected).

| #   | File (create / modify)                                         | What and why                                                                                                                                                                                                                                                                | AC         |
| --- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | R — header (lines 3, 5)                                        | Rules add D-03-48, D-03-50, D-04-05, D-04-09, D-04-10, D-04-15, D-04-18 (FR-050 D35 note); line 5 names the US-04-15-ops pass.                                                                                                                                              | AC-1, AC-2 |
| 2   | R — §1 purpose, scope, columns, differs                        | Purpose names Contributions. New paragraph "Scope of the US-04-15-ops pass" after the US-03-19-ops one. "eleven smoke rows" becomes "sixteen" in Columns (+ CL-1, CA-1, CA-2, CA-3, CA-7); the older paragraph's "(eleven rows)" stays. "P-3 to P-8" becomes "P-3 to P-13". | AC-1, AC-3 |
| 3   | R — §3 P-3 and prose around the P-3 table                      | P-3 drops the past-Deadline clause. Prose adds "P-9 to P-13 follow P-8", the D-04-18 sentence and the end-state sentences (spec Step 3).                                                                                                                                    | AC-2, AC-6 |
| 4   | R — §3 new table P-9 to P-13 after P-8                         | Spec "P rows", `B`, width `-`; P-12 and P-13 as in "Settled points"; the failed-P to rows mapping sentence.                                                                                                                                                                 | AC-6       |
| 5   | R — §4 Visible focus, names, 320 px                            | Spec Step 4: DatePicker/Hours/Minutes border, panel ring, new en control names; "Of the Goal and Contributions rows only CA-11 runs at 320 px".                                                                                                                             | AC-1, AC-5 |
| 6   | R — §5 GF note, GF-1, GF-2, GF-6                               | Date-submit sentence in the GF note; GF-1, GF-2, GF-6 cells per spec "Re-run row texts" (GF-1 loses "date part"). GF-11, GF-13 unchanged.                                                                                                                                   | AC-2       |
| 7   | R — §5 GL-6, GD-1 to GD-4, GD-10 to GD-12                      | GL-6 and the GD appends per spec; GD-1 Overdue wording stays (covered by #3). GD-5 to GD-9 untouched.                                                                                                                                                                       | AC-2       |
| 8   | R — §5 groups CL, CA, CE, CX, CG after GP                      | Five `###` headings and 35 rows (CL 12, CA 12, CE 4, CX 3, CG 4); `C` rows cite specs ("`C` cites").                                                                                                                                                                        | AC-1, AC-5 |
| 9   | R — §5 "Re-run (US-04-15-ops)"                                 | Spec table in the Group / Rows / four-column format after "Re-run (US-03-19-ops)", plus the `n/a` reasons line.                                                                                                                                                             | AC-3       |
| 10  | R — §6 results template                                        | Spec "Results template": item 2, "GF-1 (Deadline stop)", US-04-15-ops paragraph, CA-11 line per entry point, item 5.                                                                                                                                                        | AC-3 to 5  |
| 11  | `docs/stories/epic-04/US-04-15-ops/implementation.md` (create) | IMPLEMENTATION writes the changes, K results and the empty §6 template; the owner fills the results before `REVIEW` (D-03-09 (1)); the implementor never invents them.                                                                                                      | AC-3 to 5  |

### Settled points

- **P-12 (review F6):** one Contribution of **2 minutes** on G-Active in W2, Note `Keep-W2`. CA
  submits are 1 minute, so the CE-2 entry and P-12 differ in the `Delete: {duration}, …` name;
  CX-2 deletes the 1-minute one.
- **P-13 SQL** (as P-4; owner only, `pnpm db:psql`, local dev database, never an agent):
  `SELECT workspace_id FROM app.contributions WHERE note = 'Finalized-row';` then
  `UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = '<id>' AND week_start = '<Monday of W3>';`
  (columns from `schema.prisma`). Expected: one row updated; the id is not recorded.
- **`C` cites** (cases exist; specs in `apps/web/src/features/contributions/components/` unless
  rooted), style `file` "case":
  - CL-12: `contribution-list-error.spec.tsx` "calls onRetry once per click on Try again";
    `components/ui/load-more.spec.tsx` "shows no alert unless it failed";
    `restore-contribution.spec.tsx` "shows the destructive error toast and the same button again after a failure";
    `contribution-clear-focus.spec.tsx` "moves the focus to the page title when Clear marked the cleared href".
  - CA-5: `contribution-form.spec.tsx` "moves from Hours to Minutes and from Minutes to Note on Enter and never submits", "adds a line to the Note on Enter".
  - CA-12: `goal-contribution-dialog.spec.tsx` "shows the failure banner inside the dialog, keeps the values and repeats the same requestId"; `add-contribution.spec.tsx` "keeps the open dialog, its values and its requestId when the re-read no longer offers a trigger or Goal".
  - CE-4: `edit-contribution-states.spec.tsx` "stays open, re-reads once, resets the form to the saved row, warns, focuses Date and sends the new version next" and "shows the reloaded values in the locked dialog when the re-read row is finalized".
  - CX-3: `delete-contribution-states.spec.tsx` "on close moves the focus to the page title when the re-read removed the row Delete button", "shows the failed banner and keeps Delete when the re-read brings the same version".
  - CG-4: `goal-contributions-view.spec.tsx` "calls retry once on a click of Try again, with no toast or alert".

## Impact

- **Unchanged and byte-equal after squeezing spaces (K-3):** GF-3 to GF-5, GF-7 to GF-10, GF-12,
  GF-14 to GF-16, GL-1 to GL-5, GL-7 to GL-11, GD-5 to GD-9, groups M to GP, the three older
  Re-run tables.
- **Wording that must not change meaning:** older scope paragraphs and the earlier passes' "eleven
  smoke rows" statement (scoped to US-03-19-ops).
- **Kept results:** every row outside the new groups and Re-run (US-04-15-ops) keeps its recorded
  result; the implementation record names them (infra/AGENTS.md → Recorded pass).
- **Existing tests:** none; no `apps/*` or `packages/*` file changes; no `update` rows.
- **Spec-review F6:** settled above. The review had no other non-blocking finding.
- **Scope guard (K-8):** `git diff --stat` shows only R and the story folder.
- **Order hazard:** adding rows before the Re-run tables must keep "### Re-run (US-03-13-ops)" the
  first Re-run heading, so older anchors stay.

## Patterns

| §                                   | Topic                  | How the plan follows it (Changes #)                                                                                                                        |
| ----------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| infra/AGENTS.md Runbooks            | one file, English      | R edited in place, no new runbook (#1 to #10)                                                                                                              |
| infra/AGENTS.md Recorded pass       | results outside R      | R holds steps and expected results only; results go to `implementation.md` (#10, #11)                                                                      |
| infra/AGENTS.md Manual verification | failed check = story   | Failure path in AC-4 text of §1 "If it differs" is unchanged; no fix here (#2)                                                                             |
| web 12 Keyboard rules               | every new control      | New controls (Add, From, To, Project, Goal, Clear, Load More, Restore, saved line, View all, Try again, DatePicker panel, search field) each in a row (#8) |
| web 04 URL filters                  | Clear filters focus    | CL-6 and GL-6 expect the first filter, page title when no bar (#7, #8)                                                                                     |
| web 09a Interactive elements        | focus ring, keepFocus  | §4 Visible focus and CL-7, CL-8 busy focus (#5, #8)                                                                                                        |
| web 10a Form primitives             | Enter rule, DatePicker | GF-6, CA-4, CA-5, CA-6 per R8 and `min` (#6, #8)                                                                                                           |

## Migration

None. P-13 is a one-row owner SQL on the local dev database inside the runbook, not a migration.

## Decisions

No library, tool or pattern is introduced. ADR-021 (Playwright) is Proposed: the manual pass
stands. Next.js APIs: none used (no `apps/web` change).

## AC → test matrix

Checks are manual or shell; TEST_FIRST writes them into `tests.md` (rows K-1 to K-8 run now and
fail at base 6396b30 where the spec says; M-1 to M-3 are `not met` until the owner's pass).
`grep` on R uses the file path above.

| AC   | Test level | Check (file)              | Cases                                                                                                                                                                                   |
| ---- | ---------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | command    | K-4 (R)                   | `grep -cE "^\| (CL\|CA\|CE\|CX\|CG)-[0-9]+ +\| [BC] "` = 35 (12, 12, 4, 3, 4); each `C` row holds ".spec.tsx"                                                                           |
| AC-1 | command    | K-9 (R) added by the plan | every cited spec path of a new `C` row exists: loop over `grep -o "[a-z-]*\.spec\.tsx"` of the CL, CA, CE, CX, CG rows with `find apps/web/src -name <file>` (a typo is a broken proof) |
| AC-1 | manual     | M-1 (`implementation.md`) | group lines per column with observations and exact versions; smoke lines; kept results named                                                                                            |
| AC-2 | command    | K-1 (R)                   | "never `not met`" 0; "date part" 0; "if the form accepts one" 0 (all three present at 6396b30)                                                                                          |
| AC-2 | command    | K-2 (R)                   | GL-6 "Status select"; GF-1 "one Tab stop, a button"; GF-6 "opens the calendar", "today or later", "focus on today"; GD-1 to GD-4, GD-10 to GD-12 "Contributions section"                |
| AC-2 | command    | K-3 (R, git)              | rows listed in spec K-3 equal `git show 6396b30:docs/runbooks/keyboard-verification.md` with `tr -s ' '`                                                                                |
| AC-3 | command    | K-5 (R)                   | holds "Scope of the US-04-15-ops pass", "Re-run (US-04-15-ops)", "sixteen smoke rows", "Date-<browser>", "P-3 to P-13"                                                                  |
| AC-3 | manual     | M-1 (`implementation.md`) | Chrome, Firefox, Safari-on full; Safari-default smoke CL-1, CA-1 to CA-3, CA-7, GF-1, GD-1; every column has lines; no wholly `not run` browser                                         |
| AC-4 | manual     | M-2 (`implementation.md`) | each `not met` has defect and owning layer on its own line (or the list is empty with "none")                                                                                           |
| AC-5 | command    | K-6 (R)                   | row CA-11 holds "320", "horizontal page scroll"; R holds "only CA-11 runs at 320 px"                                                                                                    |
| AC-5 | manual     | M-3 (`implementation.md`) | CA-11 line per column for both entry points: usable yes / no, horizontal scroll yes / no                                                                                                |
| AC-6 | command    | K-6 (R)                   | rows P-9 to P-13 carry `B`; P-13 holds "pnpm db:psql", "finalized_at", "never an agent"; P-12 holds "2 minutes"                                                                         |
| all  | command    | K-7, K-8                  | `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` exit 0; `git diff --stat` only R and `docs/stories/epic-04/US-04-15-ops/*` (plus workflow files the harness writes) |

K-9 is the plan's one addition to the spec's checks: it only verifies that cited files exist.

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` are unaffected: no code changes):

- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`
- K-1 to K-6 and K-9 as `grep` / `git show` commands of `tests.md`; K-8 `git diff --stat`.
- REVIEW checks M-1 to M-3 against the owner's recorded results; without them an ops story is
  blocking (stage-contract → Manual checks).
