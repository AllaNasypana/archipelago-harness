---
artifact_type: clarification
story: US-06-22-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-12-20T13:27:56Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
feedback:
  - { at: 2026-12-20T13:25:09Z, from: HUMAN_SPEC_APPROVAL, comment: 'Three changes. (1) F2: the page re-read must not re-read the impact of an open confirmation. The impact is read when the dialog opens and on Try again only; focus, visibilitychange, online, pageshow and a Workspace revision change leave the lines and the confirm button as they are. This applies to the shared read, so the Archive Goal and Mark as Completed dialogs change the same way. Replace the "page re-read while open" row and its Tests row accordingly. (2) C2 wording: name the badge as the Goal dialogs do. en one "Goals of this project are in your plan for {weeks}. They stay there, marked Archived, and this plan will need a review."; en other "Goals of this project are in your plans for {weeks}. They stay there, marked Archived, and these plans will need a review."; uk one "Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою «Архівна», а цей план потребуватиме перегляду."; uk few, many, other "Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою «Архівна», а ці плани потребуватимуть перегляду." (3) Minor: in BFF and data, name US-06-21-api as the source of the read contract (endpoint, DTO, error codes).' }
---

# US-06-22-web — Clarification

## Questions

### Q1 [copy] — Plural forms of the Goals count line

- **Status:** answered
- **Question:** The plural forms of the Goals count line. The mockup gives only the `other` form:
  "Its 3 goals will be archived too. They keep their statuses and are restored with the project."
  / "Його 3 цілі також буде архівовано. Вони збережуть свої статуси та відновляться разом із
  проєктом."
- **Why it matters:** ADR-020 Plurals needs `en` one/other and `uk` one/few/many/other, checked by
  the parity test; the spec fixes the literals.
- **Recommended:** en one "Its {count} goal will be archived too. It keeps its status and is
  restored with the project."; uk one "Його {count} ціль також буде архівовано. Вона збереже свій
  статус і відновиться разом із проєктом.", few = the mockup text, many "Його {count} цілей також
  буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.", other = many.
- **Answer:** "yes, accept these five forms"
- **Decision:** The Goals count line is a plural message by `goalCount` with the literals of Recommended: en `one`/`other`, uk `one`/`few`/`many`/`other` (`other` = `many`).

### Q2 [copy] — Wording of the weeks line

- **Status:** answered
- **Question:** The weeks line. The mockup draws "Some of these goals are in your plans for {weeks}.
  They stay there, marked as archived, and these plans will need a review." Is it plural by the
  number of weeks only (as the Goal dialogs), and what does it say for one week or one Goal?
- **Why it matters:** "Some of these goals" reads wrong when `goalCount` is 1; a single week needs
  "plan … this plan".
- **Recommended:** plural by weeks only; en one "Goals of this project are in your plan for
  {weeks}. They stay there, marked as archived, and this plan will need a review."; other "Goals of
  this project are in your plans for {weeks}. They stay there, marked as archived, and these plans
  will need a review."; uk one "Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою про архів, а цей план потребуватиме перегляду.", few, many and other "Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою про архів, а ці плани потребуватимуть перегляду." Neutral wording fits one Goal or many.
- **Answer:** "yes, accept this wording, plural by weeks only"
- **Decision:** The weeks line is a plural message by the number of weeks only, with the literals of Recommended; it does not vary by the number of Goals.

### Q3 [behaviour] — The page re-read and an open confirmation

- **Status:** answered
- **Question:** Rejection comment (1): must the page re-read (focus, visibilitychange, online,
  pageshow, a Workspace revision change) leave the impact of an open confirmation alone, so that
  it is read on opening and on Try again only — for the Archive Project dialog and, through the
  shared read, for Archive Goal and Mark as Completed (US-06-21-web, accepted)? Is this a rule
  of the epic for every confirmation that names weeks?
- **Why it matters:** Spec v2 chose the opposite (the delivered Goal behaviour): a re-read makes
  the confirm `aria-disabled` until it ends (spec-review F2). The change alters accepted
  dialogs and their tests; as an epic rule it goes to `decisions.md`.
- **Recommended:** Yes, as the comment says, recorded as an epic decision: D45 calls the list
  information, and a plan changed elsewhere must not block the action.
- **Answer:** "так, підтверджую Q3 як правило епіку D-06-33"
- **Decision:** D-06-33: the impact of an open confirmation is read on opening and on Try again only; the page
  re-read leaves its lines and its confirm button as they are, in the Project and the Goal dialogs.

### Q4 [copy] — The weeks line names the badge

- **Status:** answered
- **Question:** Rejection comment (2): does the weeks line say "marked Archived" / "із позначкою
  «Архівна»", as the Goal dialogs do, instead of the mockup's "marked as archived" / "із
  позначкою про архів" accepted in Q2?
- **Why it matters:** Replaces the literals of C2; the mockup copy gives way to the owner's.
- **Recommended:** The four forms of the comment: en one "Goals of this project are in your plan
  for {weeks}. They stay there, marked Archived, and this plan will need a review."; en other
  "Goals of this project are in your plans for {weeks}. They stay there, marked Archived, and
  these plans will need a review."; uk one "Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою «Архівна», а цей план потребуватиме перегляду."; uk few, many, other "Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою «Архівна», а ці плани потребуватимуть перегляду."
- **Answer:** "так, підтверджую ці чотири форми замість Q2"
- **Decision:** The weeks line keeps its plural by the number of weeks and takes the four literals of Recommended
  ("marked Archived" / "із позначкою «Архівна»"); they replace the literals of Q2.

### Q5 [contract] — The source of the read contract

- **Status:** answered
- **Question:** Rejection comment (3): does the spec name US-06-21-api as the source of the read
  contract (endpoint, DTO, error codes) under BFF and data?
- **Why it matters:** The read is US-06-21-api's; the spec pins only US-06-22-api (`depends_on`).
- **Recommended:** Yes; a reference only, no change of behaviour.
- **Answer:** "так, підтверджую Q5"
- **Decision:** The spec names US-06-21-api as the source of the read contract (endpoint, DTO, error codes)
  under BFF and data.

## Decisions

- C1 (Q1): the Goals count line is plural by `goalCount`; en `one`/`other`, uk
  `one`/`few`/`many`/`other` with the literals recorded in Q1.
- C2 (Q2): the weeks line is plural by the number of weeks only, with the neutral wording "Goals
  of this project …"; no second plural axis by Goal count. Its literals are superseded by C3.
- C3 (Q4): the weeks line names the badge as the Goal dialogs do; its four literals are those
  recorded in Q4.
- D-06-33 (Q3): the impact of an open confirmation is read on opening and on Try again only; the
  page re-read leaves it — recorded in the epic's decisions.md.
- C4 (Q5): the spec names US-06-21-api as the source of the read contract.

## Assumptions

- None.

## Out of scope

- None.

## Needs an ADR

- None.

## Spec checklist

- The dialog's list: the Goals count line, `blocksWork`, the weeks line, `nothingDeleted`, in
  that order; the count line absent at `goalCount` 0, the weeks line absent with no weeks (R1,
  R2).
- The `en` and `uk` literals of both plural messages exactly as C1 and C3, their keys under
  `projects.details.archiveDialog`, and what happens to `keepsStatuses` and `weeklyFocus`.
- The BFF read of the Project archive impact: route, error mapping, session end on a GET (R3).
- Read on every opening with no cache; loading state with Archive Project `aria-disabled`; read
  error with Try again and the button still `aria-disabled`; focus after a retry (R4, AC-2).
- D-06-33: how the shared read stays out of the page re-read, the UI state while the page
  re-reads with the dialog open (lines and confirm unchanged), the tests that observe it, and the
  changed behaviour and tests of the Archive Goal and Mark as Completed dialogs.
- BFF and data names US-06-21-api as the source of the read contract (C4).
- Weeks as date ranges through `formatCalendarRange` and `formatList`, counts through
  `formatPlural`; no week or date computed in the web (R3).
- Cancel, confirm, the Archive failure banner inside the dialog, focus on open and on close (R5,
  R9, AC-3).
- Restore: at once, no success notification, error toast; the Goals table after the re-read (R6,
  R7, AC-4).
- What moves out of `features/goals` to shared folders (R8) and the existing tests that change.

## Story changes

- Front matter: `epic_refs` gains `D-06-33`.
- Notes gains: "The impact is read when the dialog opens and on Try again only; the page re-read
  leaves an open confirmation as it is, also in the Archive Goal and Mark as Completed dialogs
  (D-06-33)."
- The four ACs stand as written.
