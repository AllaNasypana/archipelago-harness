---
artifact_type: specification_review
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:15:35Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-21-web — Spec review

## Verdict

PASS. The spec covers every story AC, every clarification decision (C1–C3) and every
Spec-checklist item. It stays inside D-04-18's scope (the first day plus the api's error, with no
Zod mirror), and its primitive and adapter changes match the delivered code. There are no blocking
findings.

## Findings

| #   | Severity     | Area             | Spec location                              | Finding                                                                                                                                                                                                                                                                | Fix                                                                                                                                                                         |
| --- | ------------ | ---------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Size and quality | Form, "Submit sends the Deadline as today" | Can be read as "sends today's date". The intent is "as it does today (unchanged)".                                                                                                                                                                                     | Reword it to "unchanged: `''` becomes `null` as delivered".                                                                                                                 |
| F2  | non-blocking | Size and quality | Components, `hooks/use-date-picker.ts` row | "Returns `earliest` and `openDay`-free API otherwise unchanged" is garbled. It is also unclear whether `openDay` is returned or stays internal.                                                                                                                        | State the API plainly. The hook adds `earliest` to its return value, `openDay` is internal and used by `handleOpenChange`/`handleOpenAutoFocus`, and the rest is unchanged. |
| F3  | non-blocking | Design           | Calendar rules, Open points                | Selected-and-disabled (60 % opacity over the `bg-primary` fill) is left to the plan. Pattern 9a exempts disabled controls from contrast, and the state is also carried by `aria-selected` plus `disabled`, so NFR-005 "not by color alone" is met without a new class. | The plan can close this open point by citing 9a. Add a class only if the mark is not visible at all.                                                                        |
| F4  | non-blocking | Testability      | AC-2 / Tests                               | react-day-picker 10 hides days before `startMonth` (`createGetModifiers`: `isBeforeNavStart` → hidden). Its keyboard focus (`getNextFocus`) skips disabled days and stops at `calendarStartMonth`. The spec's "stopped by the library" claim is right.                 | In the hook/component specs, assert that ArrowLeft and PageUp from today do not move the focus onto a past day. Then the AC-1 keyboard clause has its own test.             |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 are spec AC-1…AC-5. C1 is AC-2, AC-6 and the Calendar rules. C2 is Strings. C3 is AC-4. Every Spec-checklist row (route, primitive, adapters, outcomes, UI states, strings, tests) is present.
- **Testability:** OK. Each AC is observable on its own. The refusal, the stale-before-refusal order, a past stored date and Clear each have their own AC or state row. 320 px is planned as a manual row with the asserted classes (F4 sharpens AC-1).
- **Context:** OK. Every Sources quote is met or named Out of scope (FR-016/FR-018, BR-018, ADR-014, ADR-020 by existing code). I verified three quotes against their sources: BR-008 (BRD l.190), GOAL-AC-06 and GOAL-AC-11 (EPIC-03 l.212, 217), and D-04-18 and D-04-16 (epic-04 decisions). All three match. Nothing next to them binds the story beyond the packet. I found no `context_gap`.
- **Faithfulness:** OK. Nothing in the spec lacks a source. The C1 rule is limited to the lower bound, and `max` is out of scope because no picker passes a value after `max`. The spec does not contradict BR-008, GOAL-AC-06 or D-04-18. The GOAL-AC-11 drift is recorded under D-04-18.
- **Boundaries:** OK. The business rule stays in NestJS, and the web mirrors no rule. The adapter produces `fieldErrors.deadline` in `lib/api` (pattern 07, as `goal_name_taken` does). The outcome is mapped by `code`. The file roles follow §8. The primitive stays in `components/ui` and `src/hooks`, and it imports no feature. Today comes from the server (`requireToday`, D-04-16, ADR-014).
- **Security:** OK. There is no new route handler and no session or cookie change. The existing `withSameOrigin`/`sessionFailureResponse` path is reused, nothing is logged, and no token reaches the client.
- **Contract:** OK. `422 goal_deadline_before_today` with `fieldErrors.deadline: ['goal_deadline_before_today']` on Create and Update matches the US-04-21-api spec (Errors, AC-1, AC-3, AC-5), and Update's `stale_write` comes first (api AC-4). There is no mirrored field, so no vector set is needed (D-04-18). `deadlineVectors` stays format-only. Delivered code confirms the 422 would currently be dropped: `apiFailure` keeps `fieldErrors` only for a 400, and the current `expected` lists have no 422. The change is therefore needed and correctly placed. `bffErrorResponse` passes `failure.status` through.
- **Design (web):** OK. The spec names the mockups (`foundations` Date picker, `06-create-goal` Deadline calendar, `13-edit-goal`) and applies the correction (BR-008/D-04-18 over "any day can be chosen"). It lists every UI state: the open calendar empty, in range and past stored, the refusal, stale, and load failures. It gives one key in both `en` and `uk` (C2), and `edit-goal-strings.spec.ts` exists. See F3.
- **Conventions:** OK. No project-wide convention is invented. The spec uses ADR-008, ADR-004, ADR-014 and ADR-020 as decided. No Next.js API is named, so no doc citation is needed.
- **Size and quality:** OK. The story is still small: one feature line, three primitive files, two adapters and two outcome mappers. There is no speculative option and no copied rule text. See F1 and F2.
- **Risk:** OK. `risk: normal` in the spec matches the story.
