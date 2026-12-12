---
artifact_type: specification_review
story: US-05-02-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-12T17:15:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-02-web — Specification review

## Verdict

PASS — spec v3 applies the owner's two changes from HUMAN_SPEC_APPROVAL (points 1 and 2), keeps
points 3–6 as the owner asked, and the edits agree with the sections next to them.

## Owner comment (HUMAN_SPEC_APPROVAL, 2026-12-12T17:11:28Z)

| Point | Status | Evidence in spec v3 |
| --- | --- | --- |
| 1 (was F3) | resolved | AC-5 and Design → hook both define `hasChanges` as `parseProgressText(text) !== openingProgress \|\| note !== ''`. Invalid text (`null`) counts as changed. `'040'` against 40 is unchanged, and `parseProgressText('040')` = 40 under `^\d{1,3}$`. Overrides C3's "numeric text" wording by the owner's decision. |
| 2 (was F4) | resolved | BFF and data: `expected` has only `401 session_invalid`/`session_expired`, `fields: []`. Checked in `lib/api/errors.ts`: `fieldErrorsOf` with `[]` rejects every entry, so an api `400 validation_failed` becomes `unexpectedFailure` (`500 unexpected`), as the spec says. AC-4's api `400/403/404/409/422` → banner and AC-6's "mapped `BffError` with its status" still hold. |
| 3, 4, 6 | kept | C1 and the Note length rule (US-05-06-web) are unchanged. |
| 5 | met | `wc -c` spec.md = 17926 of 18000. |

## Findings

None.

## Checked

- **Coverage:** story AC-1…5, C1–C4 (C3 as the owner amended it) and every Spec-checklist item
  are in spec AC-1…6 and the Design: OK.
- **Testability:** each AC can be observed on its own. Error, session end, busy state, both focus
  endings, the changed/unchanged cases (`040`, moved back) and BFF `400`/`403` have their own
  clauses: OK.
- **Context:** every Sources quote is met or named Out of scope. Re-opened against their sources:
  FR-050 D35 (BRD l. 657) and D35 (l. 1164); epic §3.2 (l. 83, 91) and PRG-AC-38 (l. 214);
  D-04-27 (epic-04 decisions l. 408–420; D-04-28 next to it is the Contribution day-total warning,
  not binding here); README → Goal Details (l. 516) and Update Progress dialog (l. 532). Quotes
  match; no binding rule missing: OK.
- **Faithfulness:** nothing beyond the ACs, C1–C4, the owner's comment and the README: OK.
- **Boundaries:** same-origin BFF route with `withSameOrigin`, the adapter in `lib/api` mapping
  once (pattern 07), `parse…Body` via `server.ts`, pattern 08 file roles, `NOTE_MAX` move to
  `lib/utils` (≥2 features): OK.
- **Security:** body rebuilt from parsed fields, no token to the client, only `session_*` ends the
  session, no logging: OK.
- **Contract:** `updateGoalProgress`, `{ progress, note, version }` and the codes match
  US-05-02-api; both progress mirrors iterate `progressVectors.progress` (ADR-004);
  `GOAL_VERSION_MAX` = 2147483647 (`features/goals/constants.ts`) matches the DTO: OK.
- **Design (web):** mockup 01/02 states, README corrections, `outline` and primary triggers,
  `xs` = 360 px (`styles/theme.css`), form-dialog focus rules, every key in `en` + `uk`, 320 px:
  OK.
- **Ops:** not applicable.
- **Conventions:** ADR-012, -016, -019, -020 followed; no new project-wide convention: OK.
- **Size and quality:** small story (one dialog with its trigger, justified in story.md); no
  speculative layer: OK.
- **Risk:** `normal` matches story.md: OK.
- **Code claims checked:** `FormDialogValue` has `openerRef` and `forgetOpener`; `restoreFocus`
  falls back to `main h1` for a null or detached opener; `handleFormEnterKeyDown` treats a range
  input as a field and keeps Enter in a textarea; `focusFirstField` picks the first `input` (the
  slider; the Goal is a `role="group"`, not an input); `StateBlock` has an `action` prop; the
  route template `app/api/goals/[id]/route.ts` uses `sessionFailureResponse` and
  `bffErrorResponse(unexpectedFailure)`; the three `goal-details.spec.tsx` test names exist
  (l. 229, 481, 548).
