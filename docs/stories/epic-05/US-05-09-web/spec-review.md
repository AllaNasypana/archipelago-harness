---
artifact_type: specification_review
story: US-05-09-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-13T00:24:58Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-09-web — Specification review

## Verdict

PASS. Spec v4 now matches story AC-2 (v3), clarification Q3–Q5 and the amended D-05-13. Every AC
has an automated part and a deferred manual row. No blocking finding is left.

## Previous findings

- F4 — resolved:
  - Clarification Q3–Q5 record the owner's fill, means and `--pressed` rest. Story AC-2 and
    D-05-13 are amended, and `context.md` v2 quotes the amended D-05-13.
  - Spec AC-2, Contrast and Out of scope cite these sources. The Open point is gone.
- F5 — resolved by option (b):
  - Placement and the disabled dim sit on a wrapper `div`.
  - The bar keeps `block max-w-none` (see F5 below for what is left).

## Findings

| #   | Severity     | Area        | Spec location                         | Finding                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                  |
| --- | ------------ | ----------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2  | non-blocking | Boundaries  | Where the styles live                 | `@utility range-slider` serves one element used once, while pattern 9 homes interactive elements in `components/ui/<name>/`. Tailwind arbitrary variants (`[&::-webkit-slider-thumb]:…`) would also allow JSX, so the reason "one selector list cannot mix engines" is not the whole picture. | Owner's choice: keep the utility and promote a pattern 9 line at acceptance (the spec's Promote point), or use a `components/ui/range-slider` primitive. |
| F3  | non-blocking | Conventions | `range-slider` notes; AC-3            | 9a Disabled says "no pointer events". The spec keeps the pointer so the not-allowed cursor of D-05-13 shows, as `fieldSurface` does.                                                                                                                                                  | Optional Promote point: a 9a line saying that a disabled native control keeps its pointer for the not-allowed cursor.                                |
| F5  | non-blocking | Boundaries  | Components → slider's row             | Pattern 9 says the `ProgressBar` `className` "sets placement only". `max-w-none` sizes the bar: it lifts `.progress-bar`'s `max-w-md` so the bar can fill the ~462 px row. The spec states this.                                                                                     | Keep as written, or add a full-width modifier to `.progress-bar` / `ProgressBar` if another caller needs one.                                       |

## Checked

- **Coverage:** OK.
  - Story AC-1 to AC-4 map to spec AC-1 to AC-4.
  - Clarification Q1–Q5, C1 and C2 are covered.
  - Each Spec-checklist item is covered: the element and `initialFocus`, the look part by part,
    the fill layer (value, `aria-hidden`, no pointer or focus, alignment, dimming), the styles'
    home, the ring, the disabled look, contrast, the mockup precedence, the UI states, unchanged
    behavior, no strings, and the deferred checks with the 320 px row.
- **Testability:** OK.
  - Each AC names its jsdom part: classes found by role, the bar by
    `getByRole('progressbar', { hidden: true })` inside the dialog, and the `theme.spec.ts`
    blocks. The rest is a deferred manual row.
  - Pages that assert zero `progressbar` roles (`goal-progress.spec.tsx`) are unaffected, because
    the new bar is `aria-hidden`.
  - The contrast rows `primary`/`card` and `ring`/`card` exist in the `theme.spec.ts`
    `it.each` "%s on %s reaches %s:1".
- **Context:** OK.
  - Checked at source: NFR-005 (Requirement, Dialogs, Browsers), PRG-AC-04, PRG-AC-09, the design
    README → EPIC-05 → Update Progress dialog (l. 532) and D-05-13 (amended, `decisions.md` v10).
  - The README passage goes on to cover Save and the failure states. US-05-02/03/06-web deliver
    them, and the spec lists them as met unchanged.
- **Faithfulness:** OK. The 8 px bar, the 20 px thumb and the 24 px box come from D-05-13
  ("at least 24 px") and R6. Nothing contradicts BRD → epic → PRD.
- **Boundaries:** F2, F3, F5 (non-blocking).
  - Two files change. Only tokens are used: no `style={{}}`, hex, `!important` or arbitrary
    colour.
  - The UI file only renders. The hook is unchanged.
- **Security:** OK. No BFF, cookie, session or logging effect.
- **Contract:** OK.
  - No api call, field or vector set.
  - `fieldset disabled={isStale || isLocked}` (l. 102), `initialFocus="input[type=range]"`
    (l. 62) and `sliderValue` match the code and US-05-03-web.
- **Design (web):** OK.
  - Every mockup state is covered, plus Reloading, Reloaded and Saving.
  - D-05-13 overrides the mockup and the README "accent color". The README "Design change after
    approval" step is waived by the owner (C2), with the `docs/design/` update as an open
    follow-up.
  - No new string.
- **Conventions:** F3. No new project-wide convention needs an ADR.
- **Size and quality:** OK, with the geometry checked.
  - `top-2` puts the 8 px bar's centre at 12 px. `-mt-1.5` centres the thumb.
  - The fill end stays within the thumb's 10 px radius from 0 to 100.
  - `in-disabled:opacity-60` compiles to `:where(:disabled) .in-disabled\:opacity-60` with
    `tailwindcss` 4.3.5 (re-checked), and a disabled `fieldset` matches it.
  - `max-w-none` (utilities layer) overrides `.progress-bar` (components layer).
- **Risk:** OK. `normal`, as in the story.
