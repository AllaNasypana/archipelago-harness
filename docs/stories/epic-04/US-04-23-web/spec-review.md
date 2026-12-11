---
artifact_type: specification_review
story: US-04-23-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T15:07:53Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-23-web — Spec review

## Verdict

PASS — spec v3 applies the owner's 15:02 comment (O2: same-named Goals show "{goal} —
{project}", others the name) consistently in Summary, AC-1, AC-3, Data, Design, Strings and
Tests, and keeps every v2 item. No finding blocks. Review v2 had no blocking finding. Its F1 and
F3–F6 are still open, and F2 is partly resolved (F2 below).

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                | Fix                                                                                            |
| --- | ------------ | ------------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Faithfulness | Summary O2, Open points          | Still open, now for O2. O2 is in no D-04 decision; it differs from story AC-1/Notes, C2, README → Form dialog and mockup 06.                                                                                                           | At acceptance: record O2 as a decision, amend the story, list README/mockup in Open questions. |
| F2  | non-blocking | Design       | Strings, Accessibility           | Partly resolved. Same-named options are now distinguishable. A Goal with a unique name can no longer be found by typing its Project name in the search.                                                                                | None. The human may confirm.                                                                   |
| F7  | non-blocking | Faithfulness | Data (O2), Feedback 3–4          | "Same name" is exact equality of the stored name, the only reading under ADR-015 (the web never computes `nameKey`). BR-008/D29 duplicates such as `Run`/`run` get no suffix. The separator is the em dash, where the owner typed "-". | The owner confirms both at HUMAN_ACCEPTANCE.                                                   |
| F8  | non-blocking | Testability  | Tests, require-contribution-form | `goalOption` is "{goal} — {project}" in both `en.json` and `uk.json` (7009539). So "a collision gives the `en` and the `uk` template" cannot show which locale was read.                                                               | PLANNING: assert the template is taken from `getMessages(locale)`, e.g. through a mock.        |
| F3  | non-blocking | Testability  | AC-4, first branch               | Still open. "The Goal and its error stay" cannot be reached through the dialog: a chosen Goal has its Project chosen, and Radix skips the current value.                                                                               | Prove it at hook level.                                                                        |
| F4  | non-blocking | Testability  | AC-6 (320 px)                    | Still open. There is no named check for 320 px, because jsdom has no layout.                                                                                                                                                           | A manual row in the plan, or US-04-26-ops.                                                     |
| F5  | non-blocking | Faithfulness | Out of scope, "Which Goals"      | Still open. It cites BR-013, which `context.md` does not quote.                                                                                                                                                                        | Cite BR-014 and context R2.                                                                    |
| F6  | non-blocking | Size/quality | Data, `offeredProjects`          | Still open. It names `ProjectFilterOption`. The feature alias is `FilterProject` (`types.ts:141` at 7009539).                                                                                                                          | Use the alias. PLANNING settles it.                                                            |

## Checked

- Coverage: OK (F1). Story AC-1…AC-5 map to spec AC-1…AC-7. D-04-41, C1, C3, C4, A1 and every
  Spec-checklist item are present. C2 is replaced by O2 per the two feedback entries.
- Testability: F3, F4, F8. The O2 cases are observable by role and name: two "Run" Goals in two
  Projects, a unique name, an archived same-named Goal, and names that differ only in case.
- Context: OK. I re-opened BR-008 (BRD 190), D-04-32 and D-04-33 (decisions.md 476–504), README →
  EPIC-04 → Form dialog (448) and ADR-015 → Stored name / Code and tests. The quotes match the
  sources. The spec uses ADR-015 only to say how names are stored, not as a rule the story must
  enforce, so it is not a missing binding rule (F7).
- Faithfulness: F1, F5, F7. Nothing is added beyond the story ACs, D-04-32/33/41, C1/C3/C4, A1
  and O2.
- Boundaries: OK. The label is computed on the server in `toGoalOptions`, with the signature as
  delivered. `requireAllProjects` is exported from `@/features/goals` and cached per request. The
  Project is held by the hook, not by RHF, so the save body is unchanged. No api, BFF or `bff`
  schema change.
- Security: OK. No token, cookie or CSRF effect, and user-authored names are not logged.
- Contract: OK. There is no mirrored validation rule (R5). `Goal.project.{id,name}` and
  `ProjectFilterOption` exist.
- Design (web): OK (F2). The overrides of mockup 06 (focus, option label) are named. The UI
  states table is complete. Both new keys have `en` and `uk`. `goalOption` is kept and unchanged.
- Conventions: OK. The ADR-018 order is kept (the web does not sort), and ADR-015 is respected
  (the web does not compute the key).
- Size and quality: OK (F6). Still one hook, one util, one view block and two keys.
- Risk: OK. `normal` in both the story and the spec.
