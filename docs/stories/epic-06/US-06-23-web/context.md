---
artifact_type: context
story: US-06-23-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T14:16:15Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: e6c8eaa86fed }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
---

# US-06-23-web — Context

## Story in one line

Goal Details (feature `goals`) tells the two kinds of archived Goal under an archived Project apart
by the api's `archivedWithProject` (US-06-23-api): a Goal archived together with its Project gets a
"Project archived" banner that names the Project, links to it and says Restore Project brings the
Goal back, and the page has no actions (no Restore Goal); a Goal archived on its own before its
Project keeps the delivered order banner and the disabled Restore Goal; the Goals List already
shows such a Goal in the Archived view without Edit (BRD D43).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009 (cont., D43)

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.3 item 10

> 10. A Goal archived together with its Project comes back with **Restore Project**. A Goal archived on its own before its Project: **Restore Project → Restore Goal**.

#### §2.4 Project inheritance

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening, archiving or restoring the Goal while the parent remains archived (archiving: owner decision D-03-07, `409 project_archived`). The child's own status is unchanged; its archive flag is set with the Project (§2.3 item 9).

#### GF-08 step 4

> 4. If parent Project is Archived, disable/block Restore Goal and direct user to Restore Project: it also restores a Goal archived together with it; a Goal archived before it is then restored on its own.

#### GOAL-AC-34

> - **GOAL-AC-34:** Restore Goal is prohibited while the parent Project is archived.

#### GOAL-AC-35

> - **GOAL-AC-35:** Restoring Project restores the Goals archived together with it and never the Goals archived independently before.

### docs/design/README.md

#### EPIC-03 — Archived parent

> - **Archived parent.** Every Goal of an archived Project is archived (BRD D43). Archived together
>   with it: the banner "Project archived" names the Project, has the link "Go to the project" and
>   says that restoring the project restores the goal too; no actions. Archived before its Project:
>   the banner gives the order (Project first, then the Goal), and Restore Goal stays visible but
>   disabled. The banner texts of the mockups of EPIC-03, EPIC-04 and EPIC-05 predate this rule.

#### EPIC-03 — Goals List, archived Project

> - **A Goal of an archived Project** is archived with it (BRD D43), so it is in the Archived view,
>   with "Archived" next to its Project, and has no Edit.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived; it also restores a Goal archived
>   together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
>   under its text;

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

### docs/stories/epic-06/decisions.md

#### D-06-28

> - **Decision:** The refusal stays `409 project_archived` for a Goal of an archived Project, whether it
>   was archived together with the Project or before it. `409 goal_archived` stays the refusal for an
>   archived Goal of an Active Project.

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
>   Project archives its Goals that are not archived yet and Restore Project brings back exactly
>   those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
>   Review, except a Goal completed during that week; the existing confirmations of Archive Project,
>   Archive Goal and Mark as Completed name the Goals and the weeks.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Dependency contract (US-06-23-api, DONE) | `docs/stories/epic-06/US-06-23-api/spec.md` | `GET /goals/{id}` (`GoalReadResponseDto`) and `GET /goals` items carry required `archivedWithProject: boolean`; readings with `archived`: `false/false`, own `true/false`, with Project `true/true`; no new endpoint, error or vector set |
| Generated type | `packages/api-client/src/generated/types.gen.ts` (`GoalDetailsResponseDto`, `GoalReadResponseDto`) | already has `archivedWithProject`; regenerate nothing |
| Goal read adapter | `apps/web/src/lib/api/get-goal.ts` (`Goal`, `GoalRead`, `isGoalBody`, `isGoalReadBody`, `getGoal`) | add the field to the read and its body check; `Goal` / `isGoalBody` are also used by `update-goal.ts`, `call-goal-transition.ts`, `update-goal-progress.ts`, `contributions` and many spec fixtures (Q2) |
| Banner | `features/goals/components/goal-details-gate/goal-banner.tsx` (+ `.spec.tsx`), shared `components/ui/banner` (`tone`, `action`), `GuardedLink` "Go to the project" | extend with the archived-with-Project kind |
| Banner kind and actions | `features/goals/utils/goal-view-state.ts` (`bannerKind`, `isGoalEditable`, `canCompleteGoal`, `canReopenGoal`, `canUpdateGoalProgress`), `types.ts` `BannerKind` | `bannerKind` today: `both-archived` / `archived` / `project-archived`, no field for the new case |
| Header actions | `goal-details-gate/goal-state-actions.tsx` | Restore Goal rendered for every archived Goal, `disabled` + `aria-describedby={GOAL_BANNER_ID}` when the Project is archived; must be absent for a Goal archived with its Project (AC-1) |
| Page | `goal-details-gate/goal-details.tsx` | passes `archived` / `projectArchived` to `GoalStateActions`; Archived badge and Project "Archived" badge already shown |
| Banner id | `features/goals/constants.ts` `GOAL_BANNER_ID = 'goal-both-archived-banner'` | referenced by the disabled Restore Goal |
| Messages | `features/i18n/messages/en.json`, `uk.json` → `goals.details` (`projectArchivedTitle`, `projectArchivedText`, `bothArchivedTitle`, `bothArchivedText`, `goToProject`) | new text keys in both locales (Q1) |
| Goals List | `goal-table/index.tsx`, `goal-list/index.tsx` | Edit hidden by `isGoalEditable` (Project archived); Project "Archived" badge / "(archived)" suffix; the view filter is the api's (`view=archived`) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is AC-3 new code? | No: since US-06-22-api the api lists every Goal of an archived Project as archived (Archived view), `goal-table` shows the Project badge and hides Edit (`isGoalEditable`); AC-3 needs a test, not a change | README → Goals List, archived Project; `goal-table/index.tsx`; module map `project-archiving` |
| R2 | Is AC-2 new code? | No: the `both-archived` banner (order text, link) and the disabled, focusable Restore Goal described by the banner exist; it must keep holding when `archivedWithProject` is `false` | `goal-banner.tsx`, `goal-state-actions.tsx`; mockup 09 state "16 Goal and Project archived" |
| R3 | Does the web decide which kind a Goal is? | No: only from `archivedWithProject` read from the api; never inferred from dates or the Project (root AGENTS.md §3.2) | US-06-23-api spec AC-1…AC-3 |
| R4 | Contributions rows of such a Goal? | Unchanged: Restore Project only | README → EPIC-04 → Restricted rows; story Notes |
| R5 | New BFF route or error mapping? | None: Goal Details is read on the server through `lib/api/get-goal.ts`; refusals stay `409 project_archived` | D-06-28; module map `goals` |
| R6 | Header badges for a Goal archived with its Project? | As delivered: status badge + "Archived"; Project row "Archived" badge | `goal-details.tsx`; Foundations → Badges |

## Questions for the human

### Q1 [copy] — blocking

- **Question:** The en/uk texts of the archived-with-Project banner. README fixes its content (names the Project, link "Go to the project", says restoring the project restores the goal too) but not the words; the mockup texts predate D43.
- **Why it matters:** the spec fixes the `en`/`uk` strings and the tests assert them.
- **Recommended:** title = the existing `projectArchivedTitle` ("The project “{project}” is archived" / "Проєкт «{project}» в архіві"); new text key: "This goal was archived with it. Restoring the project restores this goal too." / "Цю ціль архівовано разом із ним. Відновлення проєкту відновить і цю ціль."; tone `warning` and the existing "Go to the project" link, as the other archived-Project banners.

### Q2 [bff] — non-blocking

- **Question:** Where does the web read `archivedWithProject`: only on the Goal Details read (`GoalRead` / `isGoalReadBody`), or on the shared `Goal` / `isGoalBody` used by the Edit, transition and progress answers too?
- **Why it matters:** `Goal` is the fixture type of many specs and other adapters; requiring the field there widens the diff.
- **Recommended:** `GoalRead` only, required boolean (a body without it is `unexpected`, as any malformed body): only Goal Details shows the banner, and after a transition the page re-reads through `getGoal`.

### Q3 [states] — non-blocking

- **Question:** The delivered `project-archived` kind (Goal not archived, Project archived) cannot occur after D43 and its migration (US-06-22-api). Keep it, remove it with its texts and tests, or render it as the new banner?
- **Why it matters:** scope of the diff and of the existing tests of `goal-banner` / `goal-state-actions`.
- **Recommended:** keep it unchanged: the story does not need it, and removing delivered code is a separate cleanup (AGENTS.md §5 minimal changes).

## Needs an ADR

None.

## Drift

- Mockup `09-goal-details.html` state "16 Project archived" draws a Goal that is not archived under an archived Project, and its banner texts predate D43; README → EPIC-03 → Archived parent wins (the README says so itself).

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html` — state "16 Project archived" (banner layout: title, text, "Go to the project" link under the text; no header actions) for AC-1; state "16 Goal and Project archived" (order banner, Restore Goal visible, `aria-disabled`, described by the banner) for AC-2. Texts: README wins (Q1).
- `docs/design/mockups/epic-03-goals/01-goals-list.html` — the Archived view (AC-3).
