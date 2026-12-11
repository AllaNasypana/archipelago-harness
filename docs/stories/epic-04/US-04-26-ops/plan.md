---
artifact_type: implementation_plan
story: US-04-26-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-11T19:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
---

# US-04-26-ops: Plan

## Approach

One file changes: `docs/runbooks/keyboard-verification.md`. IMPLEMENTATION edits it in place in
file order (header lines, §1, §3, §5 rows, the re-run table, §6), formats it, and writes the empty
results template into `implementation.md`. It then asks the owner for the browser pass (Chrome,
Firefox, Safari) and records the owner's attestation by exception. The text of every row change is
in spec → Design → Row changes; this plan points to it and does not repeat it. No code, CI or
infrastructure file changes. This is the simplest way: the US-04-15-ops runbook edits are the
precedent (spec → Scope).

## Changes

All rows modify `docs/runbooks/keyboard-verification.md` except #12. Order is file order.

| #   | Location (modify)                         | What and why                                                                                                                                                       | AC       |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | l. 3 "Rules:"                             | Append D-04-32, D-04-33, D-04-34, D-04-41, D-04-42 (spec → Runbook edits).                                                                                         | AC-3     |
| 2   | l. 5 history sentence                     | After the "US-04-15-ops add…" clause add "US-04-26-ops re-checks the rows the Project fields changed". Line 4 (results rule) is unchanged.                         | AC-3     |
| 3   | §1, after the US-04-15-ops scope paragraph (~l. 30) | New paragraph "Scope of the US-04-26-ops pass" with the four points of spec → Runbook edits (§1).                                                  | AC-3     |
| 4   | §1 "If it differs", l. 59                 | "(S-1, P-1, P-3 to P-13)" becomes "(S-1, P-1, P-3 to P-14)".                                                                                                       | AC-2     |
| 5   | §3 order sentence, l. 81                  | "P-9 to P-13 follow P-8" becomes "P-9 to P-13 follow P-8; P-14 follows P-13". L. 82 (P-8 failure) unchanged.                                                       | AC-2     |
| 6   | §3 table P-9 to P-13, after P-13 (l. 99)  | New row P-14 (`B`) with the action and expected text of spec → Runbook edits (§3). Match the column layout of P-13.                                                 | AC-2     |
| 7   | §3 failure sentence, l. 101               | After "CL-9 (P-13)" add "steps (b) to (d) of CA-4 (P-14)". Step (a) still runs.                                                                                    | AC-2     |
| 8   | §5 CA rows (l. 317 to 328)                | Amend CA-1, CA-2, CA-4, CA-6, CA-7, CA-10, CA-11 in place per spec → Row changes. CA-4 keeps its two inline `C` citations, with the test names the spec gives. CA-3, CA-5 and CA-8 text unchanged. | AC-1     |
| 9   | §5 CE-1 (l. ~334) and CG-1 (l. ~351)     | Amend CE-1 and CG-1 per spec → Row changes. CE-3 stays "as CA-7" unchanged.                                                                                         | AC-1     |
| 10  | §5 CL table, after CL-12 (l. 311)         | New `B` row CL-13 at 1280 with the six steps of spec → Row changes, as a row of the CL table, after CL-12. Existing multi-step rows number their steps inline, "(1) … (2) …" (CL-6); CL-13 does the same with the six steps of the spec, each with its expected result. Update the CL heading only if it lists the row range. | AC-2     |
| 11  | Citations in CA-5, CA-12, CL-12           | Replace only the file names with the five new paths of spec → Row changes; test names unchanged. `load-more` keeps its `components/ui` qualifier.                  | AC-3     |
| 12  | §5, new "### Re-run (US-04-26-ops)" after the US-04-15-ops table (l. ~408) | The table of spec → Steps (Group, Rows (runs), Chrome, Firefox, Safari-on, Safari-default), shaped like "Re-run (US-04-15-ops)", with its `n/a` reason line. It lists rows only; results go to `implementation.md`. | AC-3     |
| 13  | §6 step 2 (l. 415 to 419)                 | New paragraph for this pass as spec → Runbook edits (§6): group lines CA, CE, CG, CL (CL-13); Safari-default CA-1 and CA-2; CA-11 line per column and entry point; CA-4 line answers D-04-32 items 1 to 3 per browser; sits beside kept results; header gains the build commit. | AC-3, AC-4, AC-5 |
| 14  | `docs/stories/epic-04/US-04-26-ops/implementation.md` (create)  | Empty results template: header fields, group lines per column, "Not met", "Not run", F-6 handoff, owner attestation placeholder. Filled after the owner pass.              | AC-4 to AC-6 |

Then `pnpm exec prettier --write docs/runbooks/keyboard-verification.md` (only that file, never
`docs/` as a whole), then `pnpm format:check`.

## Impact

- Rows not named stay byte-identical, so their kept results (US-04-15-ops 2026-12-11 and the earlier
  ones listed in §1) stay valid. Only the five citations and the nine rows change.
- P-14 adds one Goal after the GL/GP rows were recorded. No kept row counts Search-1's Goals.
- CA-3 and CE-3 gain or keep text that matches the new order but are not re-run (spec → Open points,
  F5; "Out of scope").
- The seven stale citations in other groups and CA-6's Firefox miss (F-6, EPIC-11) are untouched.
- No existing automated test depends on the runbook text. `grep -rn "keyboard-verification" apps scripts`
  is the check IMPLEMENTATION runs before editing; a hit that cites a row ID gets listed here.
- Pass step: the owner makes S-1 to S-4 and P-14 on the build commit; the implementor does not
  perform browser steps (its tools cannot).

## Patterns

| §                       | Topic                                  | How the plan follows it                                                                                                  |
| ----------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| infra/AGENTS.md         | Runbooks, Manual verification          | Runbook holds steps, marks, expected results only; results go to `implementation.md` (#12, #13, #14).                    |
| infra/AGENTS.md         | Recorded pass, later pass              | Table of re-run rows, kept results named, header with versions and build commit, bare "met" refused (#3, #12, #13, #14). |
| web 04-url-filters      | URL as filter state                    | CL-13 and CG-1 expected text states Back, Forward, Cmd+R restore the preset filters; nothing rewrites the URL (#9, #10). |
| web 10a-form-primitives | Select and read-only field keyboard    | CA-1, CA-2, CA-4, CA-10, CE-1 texts follow the built Select behaviour the spec cites (#8, #9).                           |

## Migration

None.

## Decisions

No library, pattern or convention is introduced. D-04-36 placement (runbook amend plus ops story)
is the owner-confirmed D-04-11 precedent; no ADR needed. No Next.js API is used.

## AC → test matrix

Ops: a command or a diff review per AC, or a manual check with its evidence (tests.md rows,
recorded `not met` until performed).

| AC   | Level  | Check (file)                                                                                       | Cases                                                                                                                                                                      |
| ---- | ------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | script | `grep` on `docs/runbooks/keyboard-verification.md`                                                 | CA-1 holds "Project" focus, CA-2 order has "Close, Project, Goal", CA-10 and CE-1 hold "Project", CG-1 holds "Project filter on Alpha"; CA-4 names (a) to (d); CA-6 holds "Project included"; CA-7 holds "only Search-1"; no row text left with "focus on Goal" |
| AC-1 | command | `pnpm format:check`                                                                               | exit 0                                                                                                                                                                     |
| AC-2 | script | `grep` on the runbook                                                                              | `P-14` present after `P-13`; "P-3 to P-14", "P-14 follows P-13", "steps (b) to (d) of CA-4 (P-14)" present; "P-3 to P-13)" absent; `CL-13` row has six steps               |
| AC-3 | script | `grep` on the runbook                                                                              | headings "Re-run (US-04-26-ops)" and "Scope of the US-04-26-ops pass" once each; line 3 holds D-04-32, D-04-33, D-04-34, D-04-41, D-04-42; the five old file names absent from CA-5, CA-12, CL-12 |
| AC-3 | script | `grep -rlF "<cited test name>" apps/web/src` for each new citation                                | each finds the cited file (CA-5, CA-12, CL-12 x3, plus CA-4, CA-6, CA-7, CA-10, CE-1 names)                                                                                |
| AC-4 | manual | `implementation.md` owner attestation                                                              | Chrome, Firefox, Safari-on runs of the re-run table; Safari-default CA-1, CA-2; header with date, role owner, exact versions, build commit; one observed line per group (CA, CA-4 items 1 to 3, CA-11, CE, CG, CL-13); kept results named |
| AC-5 | manual | `implementation.md`, CA-11 line per column                                                         | both entry points (list with Project select, G-Active Goal Details) at 320 px: usable, every field by Tab, horizontal page scroll yes/no                                  |
| AC-6 | manual | `implementation.md` Not met / Not run                                                              | each `not met` has row, column, page, width, defect, owning layer, amend request; CA-6 Firefox miss under F-6 to EPIC-11; or "none"                                       |

## Checks

- `pnpm format:check` (exit 0).
- `node scripts/pattern-check.mjs --width` is not needed (no comment lines in code).
- `git diff --stat` shows only the runbook and this story's folder.
- The grep checks of the matrix; `grep -rlF` of every new citation under `apps/web/src`.
- REVIEW treats an unmade owner check as not met (blocking for ops).
