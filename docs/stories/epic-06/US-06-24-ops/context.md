---
artifact_type: context
story: US-06-24-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-20T22:16:36Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-24-ops/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
---

# US-06-24-ops — Context

## Story in one line

The keyboard runbook (`docs/runbooks/keyboard-verification.md`) was written when a Goal could stay
unarchived under an archived Project. BRD D43 rules that out: archiving Gamma now archives G-Gamma
with it, and Restore Project brings it back. This story corrects P-7, P-9 and every row that uses
G-Gamma, then the owner re-runs the changed rows (a second recorded pass of EPIC-06; the epic's
own pass stays US-06-16-ops). Track `manual`: no PLANNING, no TEST_FIRST; `spec.md` →
Verification is the checklist. No app code.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009 (cont., D43)

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.

#### BR-009 (cont., D45)

> - **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### BR-014 (cont., D23)

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-032

> - **PRJ-AC-032:** Restore restores exactly the Goals archived together with the Project, leaves Goals archived before it archived, and does not change Goal status, progress or saved plans.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-35

> - **GOAL-AC-35:** Restoring Project restores the Goals archived together with it and never the Goals archived independently before.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Restoring archived entities

> - If both are Archived: Restore Project, which also restores a Goal archived together with it (BRD BR-009, D43); a Goal archived on its own before its Project then needs Restore Goal.

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first; a Goal archived together with it is restored with it (BRD D43).

### docs/design/README.md

#### EPIC-03 — Archived parent

> - **Archived parent.** Every Goal of an archived Project is archived (BRD D43). Archived together
>   with it: the banner "Project archived" names the Project, has the link "Go to the project" and
>   says that restoring the project restores the goal too; no actions. Archived before its Project:
>   the banner gives the order (Project first, then the Goal), and Restore Goal stays visible but
>   disabled. The banner texts of the mockups of EPIC-03, EPIC-04 and EPIC-05 predate this rule.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived; it also restores a Goal archived
>   together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

### docs/stories/epic-06/decisions.md

#### D-06-27

> - **Decision:** The archive time of the Project. The migration records each such Goal as archived at
>   the time its Project was archived, so BR-014 refuses Contribution dates wholly inside that period
>   after Restore, as for a Goal archived with its Project from now on.

#### D-06-29 — placement of this story

> US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.

## Existing code

| What                                                    | Where                                                                                                                                                                                                                            | Use                                                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Runbook rows to correct                                 | `docs/runbooks/keyboard-verification.md`: P-6 (l. 105), P-7 (l. 106), P-9 (l. 111), GD intro (l. 303), GD-10 (l. 318), GD-11 (l. 319), GP-3 (l. 328), CL-8 (l. 342), CL-13 (l. 347), CG-3 (l. 390), CG-7 (l. 394), CG-8 (l. 395) | every row naming G-Gamma, G-Both or Gamma (grep); GD-11 and GP-3 are read only to confirm they stay   |
| Preparation notes                                       | same file, l. 97 (P-3 to P-7 order), l. 122 (failed P rows), l. 127 (CL-8 ends with the Archive in P-9 order)                                                                                                                    | AC-1, AC-2                                                                                            |
| Pass bookkeeping                                        | §1 "Scope of the … pass" paragraphs (l. 13–49), the "Re-run (US-05-20-ops)" table (l. 531–542), §6 Results template (l. 544–572)                                                                                                 | a new scope paragraph, "Re-run (US-06-24-ops)" table and §6 line, as US-05-20-ops did                 |
| Vocabulary of row badges                                | §4, l. 160 (Goal archived, Project archived, Goal and project archived, with `uk`)                                                                                                                                               | unchanged: the texts exist                                                                            |
| Row badge rule                                          | `apps/web/src/features/contributions/utils/contribution-restriction.ts` (Goal and Project archived → `both-archived`); `contribution-row-restriction.tsx` (only `goal-archived` gets Restore Goal, else Restore Project)         | G-Gamma's rows read "Goal and project archived" / "Ціль і проєкт в архіві" with Restore Project       |
| Goal filter label                                       | `contributions.list.filters.goalArchived` "(archived)" (`features/i18n/messages/en.json`), `use-contribution-filters.ts`                                                                                                         | CL-13 (6): the Goal filter shows G-Gamma with "(archived)"                                            |
| Goal Details banner of a Goal archived with its Project | dependency spec `US-06-23-web/spec.md` → AC-1, Strings (`goals.details.projectArchivedTitle`, `archivedWithProjectText`, `goToProject`)                                                                                          | GD-10 expected text; AC-2 of that spec keeps GD-11 as delivered                                       |
| `archivedWithProject` read and the backfill             | `US-06-23-api/spec.md` AC-1…AC-3; `US-06-22-api/spec.md` AC-4, migration `apps/api/prisma/migrations/20261219201239_archive_goals_with_project`                                                                                  | a Goal of an already archived Project is archived at the Project's `archived_at` with the mark `true` |
| Archive Project dialog lines                            | US-06-22-web (DONE): count of Goals archived with the Project, weeks needing review                                                                                                                                              | P-7 / P-9 see "1 goal" for Gamma (G-Both not counted)                                                 |
| Earlier pass                                            | `docs/stories/epic-05/US-05-20-ops/` (spec → Verification, implementation results)                                                                                                                                               | format precedent; last kept results                                                                   |

## Answered by the repository

| #   | Question                                        | Answer                                                                                                                                                                                                                                                                                                                          | Source                                                               |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| R1  | Do the 19 `deferred_checks` sets run here?      | No; not quoted. They belong to the epic's pass US-06-16-ops (its AC-1 takes every deferred row of this epic's web stories); this story re-runs only its changed rows. The sets: US-00-35-web, US-00-36-web, US-06-02…11-web (all), 13…15-web, 19, 21, 22, 26-web `tests.md`. US-06-23-web, the dependency, left no deferred row | story Notes; backlog → Amendment (v6) "US-06-16-ops — no conflict"   |
| R2  | Is a second recorded pass in this epic allowed? | Yes: the backlog states it as an exception to one verification story per epic, and the backlog was approved with it                                                                                                                                                                                                             | backlog → "A second recorded pass"                                   |
| R3  | New P-7 state                                   | Gamma archived; G-Gamma archived together with it (`archivedWithProject: true`); G-Both archived on its own before (P-6), `archivedWithProject: false`. The archive dialog counts 1 Goal                                                                                                                                        | BR-009 D43, D45; US-06-23-api spec AC-1, AC-2                        |
| R4  | P-9 and CL-8 under D43                          | Restore Project Gamma brings G-Gamma back and leaves G-Both archived ("Goal archived", Restore Goal) until Restore Goal; Archive G-Archived and G-Both, then Gamma, gives P-7's state again. Archiving Gamma before G-Both would archive G-Both with it and change GD-11: the order is binding                                  | BR-011, PRJ-AC-032, GOAL-AC-35, CON-AC-27                            |
| R5  | W2 rows after P-9                               | G-Archived "Goal archived"; G-Gamma and G-Both "Goal and project archived", each with Restore Project only; "Project archived" no longer occurs in this data                                                                                                                                                                    | Restricted rows; `contribution-restriction.ts`                       |
| R6  | CG-8 badges                                     | Completed, Finalized (W5), Goal archived, Goal and project archived (G-Gamma), Goal and project archived (G-Both)                                                                                                                                                                                                               | same                                                                 |
| R7  | GD-10                                           | Banner title "The project “Gamma” is archived", text "This goal was archived with it. Restoring the project restores this goal too.", "Go to the project" a Tab stop; no header action; Archived badges as delivered                                                                                                            | US-06-23-web spec AC-1                                               |
| R8  | GD-11, CG-3, GP-3                               | Unchanged: G-Both keeps the order banner and disabled Restore Goal; an archived Goal offers no Add Contribution; Gamma's section lists Name links only                                                                                                                                                                          | US-06-23-web spec AC-2, Out of scope; runbook GP-1                   |
| R9  | BR-014 and P-9's W2 Contributions               | Fresh account: G-Gamma's first archive is P-7 (today), after W2, so the adds succeed. Reused account: the backfill dates G-Gamma's archive at Gamma's last `archived_at`, after W2; P-9 is not re-made. No row adds a Contribution inside an archive period                                                                     | BR-014 (cont., D23), D-06-27                                         |
| R10 | Columns                                         | Chrome, Firefox, Safari-on run the changed `B` rows; Safari-default `n/a`: none of the 19 smoke rows (§1 Columns) changes                                                                                                                                                                                                       | `infra/AGENTS.md` → Recorded pass; runbook §1                        |
| R11 | Which rows re-run?                              | Only the changed ones; every other row keeps its recorded result, named in the results                                                                                                                                                                                                                                          | `infra/AGENTS.md` → "A later pass … re-runs every row a fix changed" |
| R12 | Evidence                                        | Words, by exception, per group line and column; no screenshot                                                                                                                                                                                                                                                                   | `infra/AGENTS.md` → Recorded pass; runbook §1 "No screenshot"        |
| R13 | Data source                                     | Through the application only; no SQL beyond the existing owner-only P-13 / P-18 steps, which this story does not touch                                                                                                                                                                                                          | `infra/AGENTS.md` → Manual verification; story AC-1                  |

## Questions for the human

### Q1 [environments] — blocking

- **Question:** Run the pass on the reused test account (data of the earlier passes, with the
  migration of US-06-22-api applied) or on a fresh account made by P-1 to P-18?
- **Why it matters:** on the reused account P-6, P-7 and P-9 are not re-made; their new text is
  checked by the state the migration gives (R3) and by CL-8's restore and re-archive. A fresh
  account runs every P row (about 30 setup steps, two owner-only SQL steps).
- **Recommended:** reused account, after confirming the api runs on a database where
  `20261219201239_archive_goals_with_project` is applied (GD-10 shows R7's banner, not the order
  banner). P-7 and P-9 are recorded as `met` through the CL-8 cycle in each column.

### Q2 [verification] — blocking

- **Question:** Is the re-run list GD-10, CL-8, CL-13 (step 6 only), CG-3, CG-7 (G-Gamma and G-Both
  only) and CG-8, in Chrome, Firefox and Safari-on (R10, R11)?
- **Why it matters:** it fixes the Re-run table and the result lines; CG-7 is 3 widths × 2 locales.
- **Recommended:** yes. GD-11, GP-3 and the CL-8 G-Both part keep their text but run anyway inside
  the same Tab-throughs; they are not listed as changed.

### Q3 [scope] — non-blocking

- **Question:** P-7's expected also states the Archive Project dialog's count ("1 goal")?
- **Why it matters:** it is the visible proof that G-Both, archived before, is not counted (D45).
- **Recommended:** yes, one clause; the dialog's own keyboard rows stay with US-06-16-ops.

### Q4 [scope] — non-blocking

- **Question:** D-4 / D-5 archive and restore Alpha, which now cascades to Alpha's Goals. Change them?
- **Why it matters:** their expected texts (focus on the title) still hold, and Restore Alpha
  brings back exactly the Goals it archived; G-Archived, archived on its own, stays archived.
- **Recommended:** no change; out of this story (it names P-7, P-9 and G-Gamma rows).

## Needs an ADR

None.

## Drift

- The EPIC-03 to EPIC-05 mockup banner texts predate D43; README → EPIC-03 → Archived parent wins
  (quoted).
- `decisions.md` D-02-03 ("Restore rebuilds nothing") is partly superseded by D-06-29 for Goals
  archived with the Project; the runbook follows BRD D43.
