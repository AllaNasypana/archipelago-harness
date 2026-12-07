---
artifact_type: implementation_plan
story: US-03-19-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T20:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec-review.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
---

# US-03-19-ops: Plan

## Approach

One file changes: `docs/runbooks/keyboard-verification.md` (docs only; infra/AGENTS.md Scope). The
binding texts are spec → "Steps", "Row texts", "New section" and "Results template"; the implementor
copies them into the runbook's table style and does not rephrase the phrases K-1 to K-11 check, so
the plan fixes only where each edit lands and how the spec-review note F10 and the spec open point
are answered. The empty results template goes into `implementation.md`; the owner fills it before
`REVIEW`. Only the runbook is formatted. Nothing is fixed here (AC-4). Same shape as the
US-03-15-ops plan.

## Changes

| #   | File                                                               | What and why                                                                                                                                         | AC         |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `docs/runbooks/keyboard-verification.md` (modify) lines 3, 5       | Rules line adds D-03-46; intro adds the US-03-19-ops sentence (spec Step 1)                                                                          | AC-1, AC-2 |
| 2   | same, §1 after "Scope of the US-03-15-ops pass"                    | Add "Scope of the US-03-19-ops pass" (Step 2); "If it differs": `P-3 to P-7` becomes `P-3 to P-8` (Step 3)                                          | AC-3, AC-5 |
| 3   | same, §3 after row P-7                                             | New setup row P-8 (mark `B`, width `-`) with the 9 / 12 option text and the failure rule (Step 3)                                                    | AC-5       |
| 4   | same, §4 bullet "Visible focus"                                    | Replace the selects clause with the spec's "Visible focus (§4)" text; the rest of the bullet stays (Step 4)                                          | AC-2       |
| 5   | same, §5 GF heading note                                           | Extend the note: this pass names submits `Select-<browser>-<n>`, Alpha only (ADR-015); earlier names stay (Step 5)                                  | AC-2, AC-3 |
| 6   | same, §5 rows GF-1, GF-2, GF-3, GF-11                              | Replace only the list-run part per "Row texts"; from-a-Project and Edit text, Action (except GF-2), marks and widths stay (K-11)                      | AC-2       |
| 7   | same, §5 row GF-7                                                  | Replace Action and Expected per "Row texts" (steps (1) (2) (3) inline); drop the Safari exception (K-1)                                              | AC-1, AC-2 |
| 8   | same, §5 row GL-1                                                  | Expected: one stop each, "no hidden control", Safari-default smoke line                                                                              | AC-2       |
| 9   | same, §5 rows GL-4, GL-5                                           | GL-4 Action and Expected per spec; GL-5 Action/Expected per spec, Windows sentence removed                                                            | AC-1, AC-2 |
| 10  | same, §5 after GF-15 and after GL-10                               | New rows GF-16 and GL-11 (`B`, width 1280), texts per spec; GF-13 and GL-10 untouched                                                                | AC-5       |
| 11  | same, after "Re-run (US-03-15-ops)"                                | New section "Re-run (US-03-19-ops)": rule sentence, five-row table, `n/a` reasons, §4 line (spec "New section")                                       | AC-3       |
| 12  | same, §6 items 2, 3, 4                                             | Item 2 paragraph, item 3 `miss (GF-7 (3), GF-8)`, item 4 Windows sentence deleted, "none standing"; header line (spec "Results template")             | AC-2, AC-3 |
| 13  | `docs/stories/epic-03/US-03-19-ops/implementation.md` (create)     | Front matter, short Done list (grep counts, prettier result), empty results template of the spec; the owner fills it                                  | AC-3, AC-4 |

Details (one fact once):

- **Wording.** Table cells stay one line per row, steps inline. Prettier re-pads the whole table
  (K-9): expected, not a defect.
- **Row order.** GF-16 sits after GF-15 and GL-11 after GL-10, so existing IDs and the Results
  template's ID lists keep their places.
- **Windows (K-4).** The three lines go: GL-5 row, and §6 item 4 over two lines. No Windows word
  stays in the runbook.
- **Open point (Status / Priority focus).** Checked in `select-search.spec.tsx` ("keeps the focus on
  an option, not in a field, when the list opens", AC-7; a keyboard open focuses the field only with
  the search): the GL-4 wording "on an option for Status and Priority, in the search field for
  Project (12 options)" is right. No spec change needed.

## Impact

- No code, test, CI, Prisma or `packages/*` change; no existing test expectation changes.
- Row IDs, marks and widths of existing rows stay, so references by ID (earlier results, backlog)
  stay valid. GF-13, GL-10, GL-2, GL-3, GL-6 to GL-9, GF-4 to GF-6, GF-8 to GF-10, GF-12, GF-14,
  GF-15 and the EPIC-02 groups stay unchanged apart from table re-padding (K-5 squeezes spaces).
- Not touched: `docs/design/README.md` "native select" drift (spec Out of scope).

## Patterns

| §                                   | Topic                      | How the plan follows it (Changes #)                                                                              |
| ----------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| infra/AGENTS.md Manual verification | recorded pass, later pass  | Only changed rows re-run, kept results named, results by exception, `not met` to a web story: #2, #11, #12, #13 |
| infra/AGENTS.md Scope               | docs only, no app code     | Changes list the runbook and story files: #1-#13                                                                 |
| web 12-tests (keyboard bullet)      | keyboard pass of new focus | New focusable search field gets rows GF-16 and GL-11: #3, #10                                                    |
| web 10a-form-primitives             | select is a single stop    | Rows say one Tab stop, no hidden control, from US-03-18-web AC-4: #6, #8                                         |

## Migration

None.

## Decisions

- No library, tool or Next.js API; no ADR needed. Browser automation stays unapproved (D-03-01 item
  6), so AC-3 to AC-5 are manual checks.
- Edit in place with the Edit tool, one row per call; then `pnpm exec prettier --write` on the
  runbook only.
- K-10 (F10): the diff check ignores orchestrator-owned paths, `docs/workflow/**` and
  `docs/stories/epic-03/backlog.md`.

## AC → test matrix

| AC   | Level  | Check                                                                                  | Cases                                                                                                                                                                                              |
| ---- | ------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | script | `grep` on the runbook: spec K-1, K-2                                                   | "Safari keeps it closed" 0; "Space or Arrow Down in Safari" 0; GF-7 and GL-4 hold "in any of the three", "Tab closes the list"; GF-7 holds "a letter"                                              |
| AC-1 | manual | M-1: owner's GF-7 and GL-4 lines per full column                                       | Three observations (opened on Enter, held Enter reopened, choice reopened) and where the focus was while open, per browser                                                                          |
| AC-2 | script | `grep`, `awk`, `git show`: spec K-3, K-4, K-5, K-11, K-9                                | K-3 phrases per row and §4; `Windows` count 0; GF-13 and GL-10 equal at 1b09685 (spaces squeezed); K-11 kept phrases present; prettier `--check` exits 0                                           |
| AC-3 | script | `grep`: spec K-6, K-7                                                                  | "Re-run (US-03-19-ops)", "Scope of the US-03-19-ops pass", "D-03-46", "Select-<browser>", "miss (GF-7 (3)"                                                                                          |
| AC-3 | manual | M-2: owner runs the table in Chrome, Firefox, Safari-on; GF-1 and GL-1 in Safari-default | Header (date, owner, versions, dev-tools Tab stop); group lines GF, GL per column; kept results named by story and date; Safari-default smoke lines; Firefox Ctrl+Enter miss under F-6, a submit `met` |
| AC-4 | manual | M-3 and K-10: review of `implementation.md` and the diff                                | Each `not met` has defect and layer `web` on its own line (or "none"); diff touches only the runbook and this story's files (workflow-owned paths excluded)                                         |
| AC-5 | script | `grep`: spec K-8                                                                       | P-8 holds "9 options", "12 options"; two `B` rows GF-16 / GL-11; GF-16 holds "Search projects…"; "P-3 to P-8"                                                                                      |
| AC-5 | manual | M-4: GF and GL lines state the GF-16 / GL-11 observations                               | Typing narrows, "No matches", Arrow Down / Up, Enter picks first match, Escape and Tab close without change, caret and focus in words, `field-focus` border                                         |

## Checks

- Spec K-1 to K-11 `grep`/`awk` checks on the runbook (K-1 to K-4, K-6 to K-8 fail before the edit).
- `git diff --stat -- . ':!docs/workflow' ':!docs/stories/epic-03/backlog.md'` shows only the runbook
  and `docs/stories/epic-03/US-03-19-ops/*`.
- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` exits 0.
- REVIEW reads the owner's results in `implementation.md`; with none, M-1 to M-4 (AC-1, AC-3, AC-4,
  AC-5) are `not met` (stage-contract → Manual checks).
