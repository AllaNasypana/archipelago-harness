---
artifact_type: specification_review
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:15:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
verdict: PASS
---

# US-05-06-web — Spec review

## Verdict

PASS. Every story AC, clarification decision (C1–C4) and Spec-checklist item is in the spec. Each
AC can be tested. What the spec says about the code matches the repository. The findings below
are judgement calls for the owner.

## Findings

| #   | Severity     | Area        | Spec location                         | Finding                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                                                                             |
| --- | ------------ | ----------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-4 "the focus stays where it was"   | A click on the `aria-disabled` Save (`keepFocus`, so no native `disabled`) puts the focus on Save itself. Only Ctrl/Cmd+Enter in a field shows the "stays" case. The intent is that the hook moves no focus and shows no banner (unlike US-05-02-web AC-4, which focuses Save).          | Optional rewording: "the hook moves no focus: a click or Enter leaves it on Save, Ctrl/Cmd+Enter leaves it in the field". The tests can follow the intent as the spec stands now.                               |
| F2  | non-blocking | Design      | Design → hint line                    | Mockup `progress.js` l.447 draws the current-value line as `hint-line text-xs` with a `size-3.5` `info` icon. The spec copies the existing `goal-progress.tsx` hint instead (`hint-line` at `text-sm`, `mt-0.5 size-4 shrink-0` icon), and "Mockup drift" does not list this difference. | Owner's choice: (a) keep the existing `.hint-line` look, which is consistent with the page, and add it to "Mockup drift"; or (b) follow the mockup's smaller size. That would add a class variant (pattern 09). |
| F3  | non-blocking | Context     | Accessibility → deferred manual check | D-05-06 says "The web stories keep their manual checks at acceptance". The spec, following R14 and the stage contract, defers the Chrome/Firefox/Safari and 320 px checks to US-05-07-ops instead. US-05-02-web kept a Chrome check at acceptance.                                       | No spec change needed if the owner accepts the stage contract's deferral. Otherwise, add a short Chrome check at acceptance as US-05-02-web did.                                                                |

## Checked

- **Coverage:** OK.
  - Story AC-1 → spec AC-1; AC-2 → AC-2, AC-3 and AC-4; AC-3 → AC-5; AC-4 → AC-6.
  - C1 → the BFF schema and AC-5; C2 → AC-3; C3 → AC-4 and Accessibility; C4 → AC-6 and the BFF table.
  - Every Spec-checklist line is covered, including the existing tests that change and both locales.
- **Testability:** OK, with F1. Error cases have their own ACs: an invalid percent, the current
  value, Note over 500, a Note control character, a blocked submit, and an api `400`.
- **Context:** OK.
  - Every Sources quote is met or named Out of scope (FR-050/051, D35/D37, PRG-AC-04, §6 row 14,
    ADR-016 §6, ADR-020, NFR-006/007, BR-032 → US-05-02-web; stale and refused → US-05-03-web).
  - I checked these quotes against their sources: design README → Update Progress dialog
    (l.532–539), D-05-05 (decisions.md l.87–99), epic §3.2 (l.82–92), and PRG-AC-02, 05, 08, 09
    and 38. Each matches its source. §3.3 next to them binds US-05-03-web, not this story.
  - F3 is about how the packet applies D-05-06, not a missing rule.
- **Faithfulness:** OK.
  - `progress_range` is a client-only code that the adapter also produces, as pattern 10a allows.
  - Validating while typing comes from the README correction. The spec states it as an exception
    for this dialog only (context → Drift).
  - Nothing beyond the story ACs and decisions is added.
- **Boundaries:** OK.
  - NestJS stays the authority: `isBlocked` ignores server errors, and after a `400` the user can
    save again.
  - File roles: a new util `to-update-goal-progress-outcome.ts` (as `toUpdateGoalOutcome`), new
    schemas in `schemas/`, the request in `requests/`, the adapter mapping in `lib/api` only
    (pattern 07).
  - Reused rather than copied: `boundedTextField` and `NOTE_MAX` come from `lib/utils`. The spec
    does not import `contributions/utils/clear-on-change-register.ts` (pattern 08).
- **Security:** OK. The route is unchanged (`withSameOrigin` and the session handling stay). No
  tokens or logging are touched. The BFF's own `400` carries no `fieldErrors`.
- **Contract:** OK.
  - `progressVectors` (`packages/shared/src/validation-vectors/progress.ts`): `progress`
    accept 0/1/50/99/100, reject −1/101/0.5/99.5. All rejects are refused by `parseProgressText`
    on `String(value)`. `note` is `contributionVectors.note` with `stored`.
  - The api `400 validation_failed` field codes and `422 goal_progress_unchanged` match context →
    Existing code.
  - `apiFailure` treats an unknown field as `unexpected`, which bears out the spec's "another field → banner".
- **Design (web):**
  - Mockup states Validation (out of range, not whole, empty, note over 500) and Same value (06)
    are mapped. Saving, Server error and Unsaved changes stay as in US-05-02-web.
  - `aria-disabled` comes from `Button keepFocus`.
  - Both new keys have `en` and `uk` text.
  - The mockup's `role="alert"` and raw counting are recorded as drift. F2 is not.
- **Conventions:** OK. There is no new project-wide convention. The deviation from pattern 10a
  (the field sets its own ARIA) applies to the one `Input` outside `Field` and is stated.
- **Size and quality:** OK. It is still a small story, with no speculative layers. The list of
  existing tests that change was checked against the spec files: every test that submits at the
  opening value is listed, and the tests that keep `toBeEnabled()` stay valid, because
  `keepFocus` never sets native `disabled`.
- **Risk:** OK. `normal`, the same in the story and the spec.
