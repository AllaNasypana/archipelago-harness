---
artifact_type: specification
story: US-06-24-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-20T22:27:04Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-06/US-06-24-ops/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-24-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-24-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-20T22:26:45Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-06-24-ops — Correct the archived-parent rows of the keyboard runbook

## Summary

The keyboard runbook still expects G-Gamma to stay Active under the archived Project Gamma, which
BRD D43 rules out. This story rewrites P-7, P-9, their preparation notes and every row that reads
G-Gamma so that they expect the delivered rule (G-Gamma archived with Gamma, G-Both archived on
its own before it), then the owner re-runs the changed rows on the reused test account in Chrome,
Firefox and Safari-on. The results go to `implementation.md`. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then P-7 expects: the Archive Project
  dialog of Gamma counts 1 goal (G-Both, archived before, is not counted); after the confirm, Gamma
  archived, G-Gamma archived together with it, G-Both archived on its own (P-6). The §3 notes state
  the binding order (G-Both archived before Gamma) and that the data are made through the
  application only. _(BR-009 D43, D45; `infra/AGENTS.md` → Manual verification; C3)_
- **AC-2** Given P-9 and CL-8, then they expect Restore Project Gamma to bring G-Gamma back and
  G-Both to stay archived ("Goal archived", Restore Goal) until Restore Goal; P-9's archive in its
  stated order (G-Archived and G-Both, then Gamma) gives P-7's state again; P-9's W2 badges are
  "Goal archived" (G-Archived) and "Goal and project archived" (G-Gamma, G-Both). _(BR-011 D43;
  PRJ-AC-032; GOAL-AC-35; CON-AC-27; EPIC-04 §3 Restoring archived entities)_
- **AC-3** Given GD-10, CL-13, CG-3, CG-7, CG-8 and the GD intro, then their expected results
  follow D43: GD-10 expects the banner of US-06-23-web AC-1; G-Gamma's Contributions rows read
  "Goal and project archived" / "Ціль і проєкт в архіві", with Restore Project in the list only;
  the CL-13 (6) Goal filter shows "G-Gamma (archived)". GD-11, GP-3, P-6 and P-8 are read and kept.
  _(README → EPIC-03 → Archived parent, EPIC-04 → Restricted rows; BR-011)_
- **AC-4** Given the pass, then the owner runs the Re-run (US-06-24-ops) rows in Chrome, Firefox
  and Safari-on on the reused account, Safari-default `n/a`; P-7 and P-9 are recorded through the
  CL-8 cycle in each column; `implementation.md` records the results by exception, one observation
  per group line and column; every `not met` becomes a web story. _(NFR-005; `infra/AGENTS.md` →
  Recorded pass; C1, C2)_

## Out of scope

- The deferred rows of this epic's web stories, and the keyboard rows of the Archive Project
  dialog itself: US-06-16-ops (context R1; C3). US-06-23-web deferred none.
- The dialog's weeks line (BR-009 D45): its text depends on the reused account's plans; checked by
  US-06-16-ops, not here.
- BR-014 D23 and D-06-27: no row adds a Contribution inside an archive period (context R9). CL-8
  restores and re-archives only.
- PRJ-AC-032's "does not change Goal status, progress or saved plans": proven by the api stories;
  this pass sees only the restored rows' Edit and Delete in CL-8.
- D-4 and D-5 (archive and restore Alpha): unchanged, not re-run (C4).
- A fresh account (P-1 to P-18) and any SQL step (C1; context R13).
- `docs/runbooks/cross-tab-reread-verification.md`: names no Gamma Goal (grep), unchanged.
- Fixing a defect: every `not met` becomes a story of the owning layer.

## Design — ops

### Scope

| File                                                  | Change                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/runbooks/keyboard-verification.md`              | (a) Header: rule list adds BR-009 D43 and D-06-29; pass list adds "US-06-24-ops re-checks the rows of Gamma's Goals after BRD D43". (b) §1: a "Scope of the US-06-24-ops pass" paragraph (below). (c) §3: P-7, P-9 and the notes (Row texts). (d) §5: GD intro, GD-10, CL-8, CL-13, CG-3, CG-7, CG-8 (Row texts). (e) A "Re-run (US-06-24-ops)" table after "Re-run (US-05-20-ops)". (f) §6 step 2: a US-06-24-ops paragraph |
| `docs/stories/epic-06/US-06-24-ops/implementation.md` | Written by IMPLEMENTATION: the empty results template, then the owner's results                                                                                                                                                                                                                                                                                                                                              |

Kept as they are (read, still true under D43): P-6 (one Active, one Archived Goal in Gamma before
P-7), P-8 ("Gamma (archived)" in the Project filter), GD-11 (G-Both: order banner, disabled Restore
Goal, US-06-23-web AC-2), GP-3, the §3 note "A failed P row makes its rows `not run`…", and the §4
control names: "Project archived" / "Проєкт в архіві" stays, the kind exists in the app
(`features/contributions/utils/contribution-restriction.ts` `contributionRestriction` →
`'project-archived'`); it just no longer occurs in this data.

§1 paragraph: "**Scope of the US-06-24-ops pass.** It re-runs GD-10, CL-8, CL-13 (6), CG-3, CG-7
(G-Gamma, G-Both) and CG-8, restated after BRD D43 (D-06-29), on the reused account, where the
migration of US-06-22-api archived G-Gamma as if together with Gamma; P-7 and P-9 are checked
through CL-8. Safari-default is `n/a`. Every other row and run keeps its recorded result, named in
the results: US-05-20-ops and the earlier results the paragraphs above name. The smoke list is
unchanged."

### Row texts (new expected text; the rest of each row stays)

- **P-7 Expected:** the Archive Project dialog says "Its 1 goal will be archived too…" (G-Both, archived before, is not counted, D45); after Archive: Gamma under Archived; G-Gamma archived together with it; G-Both archived on its own (P-6)
- **§3 note "P-3 to P-7 are made once…":** adds: G-Both is archived (P-6) before Gamma (P-7); archiving Gamma first archives G-Both with it (D43) and makes GD-11 wrong. On a reused account whose Gamma was archived before D43, the US-06-22-api migration archived G-Gamma as if together with Gamma; GD-10's banner shows it. The data are made through the application only
- **P-9 Action:** "Restore Project Gamma (it restores G-Gamma; G-Both stays archived, D43), then Restore Goal on G-Both and G-Archived; add a Contribution in W2 to each of G-Archived, G-Gamma and G-Both; Archive G-Archived and G-Both, then Gamma, in this order (W1 …)" — the W1–W3 clause kept
- **P-9 Expected:** in W2 the rows show "Goal archived" (G-Archived), "Goal and project archived" (G-Gamma), "Goal and project archived" (G-Both); P-7's state again
- **§3 note "Restore rows of CL-8 end with the Archive in P-9 order":** adds "(G-Archived and G-Both, then Gamma)"; its "G-Done is Reopened after the last column of the US-05-20-ops pass" adds "and of the US-06-24-ops pass"
- **GD intro:** "G-Gamma (archived with Gamma): GD-10. G-Both (archived before Gamma): GD-11."
- **GD-10 Expected:** the banner "The project “Gamma” is archived" with "This goal was archived with it. Restoring the project restores this goal too."; "Go to the project" is a Tab stop with visible focus, Enter opens the Project; no header action (no Restore Goal); no Update Progress and no Progress History Tab stop; the Archived badges as delivered; then the Contributions section's controls (CG-3); P-9 gives the section View all (US-06-23-web AC-1)
- **CL-8 Action:** "From and To = W2; Tab reaches the Goal link, then Restore. Enter on Restore Goal (G-Archived), Space on Restore Project (G-Gamma), Enter on Restore Goal (G-Both, now "Goal archived"); then the Archive in P-9 order; then G-Gamma's and G-Both's Goal Details"
- **CL-8 Expected:** before: G-Archived "Goal archived" with Restore Goal; G-Gamma and G-Both "Goal and project archived" with Restore Project only. Each restore: at once, no dialog, no toast; the busy button keeps focus, then the page title. Restore Project brings G-Gamma back: its row gains Edit and Delete, and G-Both's row becomes "Goal archived" with Restore Goal; Restore Goal: the row gains Edit and Delete. The Archive in P-9 order: Gamma's dialog counts 1 goal (as P-7); then G-Gamma's Goal Details shows GD-10's banner and G-Both's shows GD-11's (P-7's state)
- **CL-13 (6) Expected:** "Gamma (archived)", Goal on "G-Gamma (archived)" (`features/contributions/utils/to-filter-options.ts` `toLabel`)
- **CG-3:** Action names "G-Gamma (archived with Gamma)"; Expected unchanged: no Add Contribution; View all only
- **CG-7 Expected:** adds: G-Gamma's and G-Both's rows show "Goal and project archived" / "Ціль і проєкт в архіві" inside the Date cell, no Restore (`features/contributions/components/goal-contributions/goal-contribution-table.tsx` renders the badge only)
- **CG-8 Expected:** one badge per read-only row: Completed, Finalized (W5), Goal archived, Goal and project archived (G-Gamma), Goal and project archived (G-Both). No Edit, Delete or Restore on these rows; G-Rows' W4 row has Edit and Delete

The texts quoted above are the delivered strings: `en.json`/`uk.json`
`contributions…bothArchived` and `goalArchived`; `goals.details.projectArchivedTitle`,
`archivedWithProjectText`, `goToProject` (US-06-23-web → Strings); the dialog line is
`projects.details.archiveDialog.goals.one`, rendered by
`features/projects/utils/project-archive-impact-lines.ts`.

### Steps

1. IMPLEMENTATION writes the runbook edits and the empty results template, then returns
   `NEEDS_HUMAN`.
2. The owner runs S-1 to S-4 on a build at `d906d87` or later (it holds US-06-22-api/web and
   US-06-23-web); P rows are not re-made (C1).
3. Precondition, once, before the first column: G-Gamma's Goal Details shows GD-10's banner (the
   migration `20261219201239_archive_goals_with_project` is applied) and G-Both's shows GD-11's
   order banner. If either differs, every re-run row is `not run` with that reason. Then Mark as
   Completed on G-Done (P-17's last step; US-05-20-ops left it Reopened at 100%): it shows
   Completed, as CG-8 needs.
4. Per column (Chrome, Firefox, Safari-on), in this order: GD-10 (then GD-11, results kept), CG-3, CG-8, CG-7 (`en` then `uk`; 320, 360, 640 px), CL-13 (6), then CL-8 last.
   CL-8 ends in P-7's state, which the next column's GD-10 reads again. After the last column,
   Reopen G-Done.
5. The owner reports one observation per group and column; IMPLEMENTATION records it (stage
   contract → Manual checks).

### Configuration

No variable or secret. The test account signs in by the UI. Nothing written down: no credential,
email, session value, hostname, UUID or workspace id (runbook §1; AGENTS.md §7).

### Failure

| Case                                 | Effect                                                                             | Recovery                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A row differs                        | `not met`, defect `X-<n>` with row, column, page, width; layer `web` (or `api`)    | a story of the owning layer; never fixed here                                                                      |
| Precondition fails (step 3)          | every re-run row `not run`, reason "migration not applied" or the banner seen      | apply the migrations per `README.md` step 5 (`prisma migrate deploy`; owner, local dev database), then start again |
| Gamma archived before G-Both in CL-8 | G-Both archived with Gamma: GD-11 shows GD-10's banner; the next column is invalid | Restore Project Gamma, Archive G-Both, then Archive Gamma; record it as an observation, not `not met`              |
| A restore fails in CL-8              | the error toast; `not met` for that step                                           | finish the P-9 order by the remaining actions before the next column                                               |
| Rollback                             | the runbook edit is documentation: revert the file                                 | data: CL-8 ends in P-7's state; Reopen G-Done; nothing else changes                                                |

### Verification

Environment: local dev stack (S-1), reused test account (C1), build `d906d87` or later, current
Chrome, Firefox, Safari (exact versions in the header). Reach each page by keyboard (§4). Evidence
is words, by exception; no screenshot (runbook §1; context R12).

"Re-run (US-06-24-ops)" table (runbook):

| Group | Rows                               | Chrome | Firefox | Safari-on | Safari-default |
| ----- | ---------------------------------- | ------ | ------- | --------- | -------------- |
| GD    | GD-10                              | run    | run     | run       | `n/a`          |
| CL    | CL-8, CL-13 (6)                    | run    | run     | run       | `n/a`          |
| CG    | CG-3, CG-7 (G-Gamma, G-Both), CG-8 | run    | run     | run       | `n/a`          |

Its note: "`n/a` reasons: Safari-default runs smoke rows only (D-03-09 (2)); none of these rows is a
smoke row. CG-3's Action is restated (G-Gamma archived with Gamma) and its Expected kept; CG-7 keeps its G-Rows part; they re-run because G-Gamma is now
archived with Gamma (D43) and its rows read "Goal and project archived". GD-11, GP-3 and CL-8's
G-Both part keep their text and results; GD-11 runs right after GD-10, results kept. P-7 and P-9 are
checked through CL-8 (C1). A run not in the table keeps its earlier result."

Checklist (per full column):

| AC   | Row           | Expected (runbook text, Row texts)                                                                                          | Evidence to record                                                                                                                            |
| ---- | ------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-3 | GD-10         | banner title and text, Go to the project a stop, no header action                                                           | the banner seen; the Tab order in words; where Enter on the link landed                                                                       |
| AC-3 | CG-3          | no Add Contribution, View all only, per Goal                                                                                | yes / no per Goal                                                                                                                             |
| AC-3 | CG-8          | the five badges in order, no Edit, Delete or Restore on them                                                                | the badge per Goal; stops seen                                                                                                                |
| AC-3 | CG-7          | per width and locale: no horizontal scroll; G-Gamma's and G-Both's badge inside the Date cell                               | one line per column, locale and width: scroll yes / no, badge wraps inside yes / no                                                           |
| AC-3 | CL-13 (6)     | Project "Gamma (archived)", Goal "G-Gamma (archived)"                                                                       | the two labels seen                                                                                                                           |
| AC-2 | CL-8, P-9     | the W2 badges before; each restore's focus landing; G-Both "Goal archived" after Restore Project; the rows' Edit and Delete | badges before; per restore where the focus landed; G-Both's badge after Restore Project                                                       |
| AC-1 | CL-8 end, P-7 | the dialog counts 1 goal; G-Gamma GD-10's banner, G-Both GD-11's                                                            | the count line seen; the two banners seen                                                                                                     |
| AC-4 | all           | results by exception                                                                                                        | a line per group (GD, CL, CG) and column, plus a P-7/P-9 line per column, all with an observation; `not met` / `not run` each on its own line |

§6 paragraph: "The US-06-24-ops pass has one line per full column for each of GD (GD-10), CL (CL-8,
CL-13 (6)), CG (CG-3, CG-8) and P-7 / P-9 (through CL-8): what was seen and where the focus landed;
a CG-7 line per column, locale and width for G-Gamma and G-Both: horizontal scroll yes / no, badge
inside the Date cell yes / no; a precondition line (step 3). The header gains the build commit
(`d906d87` or later); every other row and run keeps the results §1 names."

### Security

Documentation only; no permission granted, no CI or production change. No personal data, secret
or identifier reaches the runbook or the results (runbook §1, `infra/AGENTS.md` → Runbooks).

## Open points

- None.

## Feedback addressed

| Finding | Change                                                                                                               |
| ------- | -------------------------------------------------------------------------------------------------------------------- |
| F1      | Verification → Re-run table note now says CG-3's Action is restated and its Expected kept, matching Row texts → CG-3 |
| N1      | GD-10 Expected adds "the Archived badges as delivered" (context R7)                                                  |
| N2      | Steps 4 and the Re-run note: "GD-11 right after GD-10, results kept"                                                 |
