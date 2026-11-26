---
artifact_type: specification_review
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T18:41:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-08-web — Specification review

## Verdict

PASS — every story AC, clarification decision (D-02-14, C1–C3) and Spec-checklist item is in the
spec and testable; the findings correct notes and test detail and block nothing.

## Findings

| #   | Severity     | Area         | Spec location         | Finding     | Fix         |
| --- | ------------ | ------------ | --------------------- | ----------- | ----------- |
| F1  | non-blocking | Faithfulness | Open points, bullet 1 | See F1 note | See F1 note |
| F2  | non-blocking | Testability  | Tests → toaster.spec  | See F2 note | See F2 note |
| F3  | non-blocking | Design       | AC-1 mobile; Position | See F3 note | See F3 note |
| F4  | non-blocking | Coverage     | Out of scope contrast | See F4 note | See F4 note |

- **F1.**
  - **Finding:** The overflow risk does not hold for `top-right`. In `sonner` 2.0.8,
    `styles.css` anchors the item with `[data-sonner-toast][data-x-position='right'] { right: 0 }`.
    A `toast.custom` item is unstyled (`data-styled=false`, no width). So the 384 px box grows to
    the **left** inside the 356 px list, and its right edge stays at the 16 px offset.
  - **Finding:** The proposed fallback could not work either. Sonner sets `--width` as an
    inline style on `[data-sonner-toaster]`. `components.css` is `@layer components`, and Sonner's
    injected CSS is unlayered, so the rule would lose. The only overrides left are
    `style={{}}` and `!important`, and both are banned (web-patterns §9, `apps/web/AGENTS.md`).
  - **Fix:** Drop the fallback, or reduce the bullet to "M1 confirms the right edge". If M1 does
    show an overflow, the width fix goes back to SPECIFICATION; implementation does not choose it.
- **F2.**
  - **Finding:** The spec leaves the custom property names to the plan, but the installed source
    already gives them. `assignOffset` writes `--offset-top`, `--offset-right`,
    `--mobile-offset-top` and `--mobile-offset-right` inline on `[data-sonner-toaster]`.
  - **Fix:** Name the four properties and their expected values (`4rem`, `1rem`) in the test row.
- **F3.**
  - **Finding:** At `max-width: 600px`, Sonner positions the list with
    `left: var(--mobile-offset-left)` and `width: 100%`, so `--mobile-offset-right` has no visual
    effect. The 16 px right gap comes from the item's `calc(100% - var(--mobile-offset-left) * 2)`,
    where `left` falls back to the 16 px default. The result meets D-02-14, but the reason the spec
    gives for it is not accurate.
  - **Fix:** Add one clause to Position saying this. Asserting the `mobileOffset` values can stay.
- **F4.**
  - **Finding:** The clarification checklist asks for the `success` border "against the page".
    The spec cites only `success`/`card`, which is asserted at 3:1. The toast also sits over the
    `background` canvas (`#f7f8fa`), and that pair is not asserted. My estimate puts it just above
    3:1. The title carries the meaning (NFR-005), and the other tones are in the same position.
  - **Fix:** Either add a `success`/`background` 3:1 row to `theme.spec.ts`, or state why the
    border needs no pair.

## Checked

- **Coverage:** OK, except F4. Story AC-1–AC-4 map to spec AC-1–AC-4. The decisions Q1–Q5
  (D-02-14, C1–C3) are covered. From the checklist: the Toaster, the tones, the tests, the
  `07-bff-errors.md` update and M1.
- **Testability:** OK. AC-1 is automated through attributes and offsets (see F2), and M1 covers
  the visual part. AC-2 gets a tone test and 10 minutes of fake time. AC-3 rests on the existing
  specs. AC-4 is M1, per C2.
- **Context:** OK. Every quote under Sources is either met or named in Out of scope (FR-015 and
  PRJ-BR-023 belong to the consumer stories). D-02-14 was decided in this story's clarification
  and is missing from `context.md`. I checked it at its source, so it is not a gap.
- **Sources verified:**
  - README: Foundations "Messages" (l. 55), EPIC-02 "Toasts" (l. 170) and "Approved" (l. 172).
  - BRD: NFR-005 and NFR-006.
  - EPIC-02: PRJ-AC-019, PRJ-AC-031 and PRJ-BR-022.
  - Epic decisions: D-02-14.
  - The quotes match their sources, and nothing next to them binds the story.
- **Faithfulness:** OK, except F1. Nothing is added beyond what the ACs and decisions support.
  "D-02-14 wins over the mockup overlay" follows the precedence rule.
- **Boundaries:** OK. The change is confined to `components/ui` (§8). The imperative API stays in
  `error-toast.tsx`. No BFF, no business rule and no `bff` schema are involved.
- **Security:** OK. No endpoint, cookie, token or log is touched.
- **Contract:** OK. There is no api call and no mirrored field, so no vector set is needed.
- **Design (web):** OK, apart from the notes in F3 and F4.
  - The success surface matches the mockup's `TOAST_TONES.success`, and the position follows
    D-02-14.
  - `4rem` clears the app header (about 57 px) and the auth LocaleToggle row (24 + 32 px).
  - The UI states are complete for a primitive.
  - There is no new key (BR-032).
- **Conventions:** OK. No new convention. The tokens already exist, and `sonner` and
  `lucide-react` are already dependencies.
- **Size and quality:** OK. Two files, two specs and one pattern line. No rename (C1) and no
  speculative options.
- **Risk:** OK. Both the story and the spec say `normal`.
