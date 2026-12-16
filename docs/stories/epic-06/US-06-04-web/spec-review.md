---
artifact_type: specification_review
story: US-06-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T17:22:08Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
verdict: PASS
---

## Verdict

PASS. Every story AC, clarification decision (C1–C7) and Spec-checklist item is in the spec as a
testable AC. The api contract, the shared vectors and the code claims match the repository. No
finding is blocking.

## Findings

| #   | Severity     | Area        | Spec location                     | Finding                                                                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                                                                                  |
| --- | ------------ | ----------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Conventions | Out of scope, 2nd bullet          | Pattern 10a says the adapter also produces a client-only code (`duration_range`, …) for the api's `400` on the same field. The spec deliberately leaves `400 goals.<i>.plannedAttention` as a generic toast. Its reason is that the client blocks every such value first, and R8 keeps `400` unchanged. The `400` can only come from client/server drift, so this is a recorded deviation, not a silent one. | Owner choice: accept the deviation as written, or map the `400` to `planned_attention_range` on the row in a later story. The latter adds a field-error path, which is scope.                                                                                        |
| F2  | non-blocking | Size        | Components `goal-refusals-of.ts`; BFF | The `goals.<i>.goalId` checks (index < sent count, a known Goal code, at least one entry) appear twice: in `lib/api/confirm-weekly-plan.ts` and again in the client `goalRefusalsOf`. Pattern 07 makes the adapter the one mapping place, and `lib` cannot import the feature. The client copy is defensive, so it is not wrong.                                                                                               | Planner may slim `goalRefusalsOf` so it only maps index → `goalId` and code → `PlanGoalState` (and trusts the BFF shape), or keep it as written.                                                                                                                       |
| F3  | non-blocking | Testability | Route; AC-4                       | The claim "the draft survives the re-read" holds only if the refreshed gate still renders `WeeklyPlanCreate`. If `requireEligibleGoals` fails on the refresh, the gate shows `WeekLoadError` and the form unmounts. The same happens if a plan was confirmed elsewhere in the meantime. These are rare, but no state names them.                                                                                                                       | Optional: add one sentence that a failed re-read shows the Load error, as on any page re-read. The draft is then lost, which matches the existing gate behavior. No test is needed beyond the existing gate tests.                                                     |

## Checked

- Coverage: OK. Story AC-1…5 → spec AC-1…6 (story AC-4 split into Goals/weeks). C1–C7 are all present. The Spec checklist is covered: vectors, field states, order, roles, guard, outcome kinds, `fieldErrors` rebuilt in the adapter, R8/R9, Enter order, `en`/`uk`, and the reversed tests.
- Testability: OK. Each AC can be observed by role or name and by sent requests. Blocked submit, refusal, week toast and Enter order each have their own AC. The reversal list matches the actual test titles in `plan-form.spec.tsx`, `weekly-plan-create.spec.tsx`, `confirm-weekly-plan.spec.ts`, `post-confirm-plan.spec.ts`, `route.spec.ts` and `route.int-spec.ts`; the tests that already type a value are correctly left out. F3 is the only gap.
- Context: OK. Each Sources quote is either met or named Out of scope (FR-050/D35 → US-06-08-web; NFR-006 → epic pass). I checked these quotes against their sources: BR-019 (BRD l.239), D-06-14 (decisions l.195), README → EPIC-06 → Validation (l.605), and FR-051/D36. The neighbouring Plan form / Reordering bullets bind other stories only.
- Faithfulness: OK. Nothing is added beyond the ACs, the R-answers and C1–C7. The mockup's `role="alert"` and row tint are overridden for stated pattern-09 reasons.
- Boundaries: OK. The api stays authoritative; Zod only mirrors. File roles follow pattern 08 (schema, utils, request, hook, flat components with one importer). Mapping happens once in `lib/api`. No new route, no session effect, `bff` schema untouched.
- Security: OK. The mutating route is unchanged (`withSameOrigin`). The body is `{ code, fieldErrors? }` with no NestJS text. Nothing is logged.
- Contract: OK. Codes, statuses and `goals.<i>.goalId` match US-06-04-api → Errors, and they are already in the generated `packages/api-client` (commit 6a676ee). `plannedAttention` and `total` vectors are named (`weeklyPlanVectors`); `goals` is covered by the Select. F1 and F2 are noted.
- Design (web): OK. It covers mockup states 03–05, `field-error`, `ineligible` and `save-error`; README Validation/Forms/Messages/Actions/Tables; the UI-states table; and every key in `en` + `uk` with the uk plural categories. Copy matches `weekly-focus.js` → `planForm`, and percents go through `formatPercent`.
- Conventions: OK. ADR-020 formatting, pattern 10 plurals, the `errors.<code>` lookup and the `progress_range` precedent are all followed. No new convention.
- Size and quality: OK. One form, client checks plus two outcome kinds; no speculative layer (F2 minor).
- Risk: `normal` in both story and spec.
