---
artifact_type: specification_review
story: US-03-03-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-03T15:01:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-03-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
verdict: PASS
---

# US-03-03-web — Specification review

## Previous findings (v3)

v3 had no open findings. Everything v3 checked in spec v4 (AC-1 to AC-6, C1 to C3, `.form-column`, the route, the form and the strings) is unchanged in v5. This round reviews the delta: AC-7, the AC-5 wording "in `en` and `uk`", Components `logo-mark.tsx` / `brand-link.tsx`, the Accessibility line, and the AC-7 tests and manual check under Open points.

## Verdict

PASS. AC-7 does what the HUMAN_ACCEPTANCE comment of 2026-12-03T14:59:10Z asks: the logo text is hidden at <= 359 px and unchanged from 360 px. It is testable, it uses the existing `xs` breakpoint, and it keeps the link name and target. There are no blocking findings.

## Findings

| #   | Severity     | Area        | Spec location           | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                          | Fix                                                                                                                                                                                                                                                        |
| --- | ------------ | ----------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Testability | AC-7 last sentence      | "Other pages keep the full logo" is ambiguous. `BrandLink` is in the header of every signed-in page, so every page with the shell gets the compact logo. The sentence means the logos in `AuthFrame` (auth layout, `app-error-page`, `global-not-found`), as Out of scope says.                                                                                                                                                                  | When the plan maps AC-7 to tests, read the sentence as "the `AuthFrame` logos (`Logo`, `LogoMark` without the prop) are unchanged". This is covered by `logo-mark.spec.tsx` "without the prop no `sr-only`". No spec revision is needed for this alone.    |
| F9  | non-blocking | Context     | AC-7, Accessibility     | `context.md` does not quote FR-045 or the design README → App shell "Header below 360 px". AC-7 changes the header these sections describe. I checked both: FR-045 (BRD l. 635) says a click on the "logo or product name" opens the Dashboard, and the link target stays. The README (l. 159–166) says the logo, language control and profile fit at 320 px. The human found that untrue in `uk` and ordered the fix. AC-7 contradicts neither. | No context revision needed. At HUMAN_ACCEPTANCE, add a Promote candidate: one clause in pattern 09's "Below 360 px use `xs:`" line (the logo link shows only the mark below `xs`). The owner may also update the README → App shell "Header below 360 px". |
| F10 | non-blocking | Size        | Open points, AC-7 tests | The AC-7 tests assert classes (`sr-only xs:not-sr-only`) rather than roles. ADR-001 prefers role and name, but jsdom cannot evaluate media queries. The precedent `profile-menu.spec.tsx` l. 44 does the same, and the accessible-name assertions in `brand-link.spec.tsx` stay. Acceptable.                                                                                                                                                     | None. The manual check at 320 and 360 px covers the visual result.                                                                                                                                                                                         |

## Checked

- **Coverage:** OK. The HUMAN_ACCEPTANCE comment maps to AC-7. AC-5 now names `en` and `uk`. The manual check covers 320 px in both locales and the logo at 320 and 360 px. Story AC-1 to AC-5, C1 to C3 and the Spec checklist are covered, as in v4.
- **Testability:** OK, with F8 on wording. AC-7 has jsdom tests for the classes, the name and the href in en and uk, plus a manual row for the visual check.
- **Context:** OK. I checked these quotes against their sources:
  - NFR-006 (BRD l. 701).
  - Foundations → Mobile (README l. 107). The rest of that bullet names the widths the mockups are checked at and binds nothing new here.
  - FR-045 (l. 635) and README App shell (l. 157–169). Both are outside the packet and both are met (F9).
  - The 360–374 px header gap was delivered by US-00-13-web (backlog l. 219), so "from 360 px unchanged" leaves no known overflow open.
- **Faithfulness:** OK. AC-7 rests on the human's comment, cited in its trace. Nothing else in the header changes (Out of scope).
- **Boundaries:** OK.
  - `xs` is `--breakpoint-xs: 22.5rem` = 360 px (`theme.css` l. 53, pattern 09 l. 51), so `xs:not-sr-only` matches "<= 359 px hidden".
  - `sr-only` / `*:not-sr-only` follows the `profile-menu.tsx` precedent.
  - The new prop is optional, so `Logo`, `AuthFrame`, `app-error-page` and `global-not-found` are untouched.
  - `BrandLink` swaps `<Logo />` for `LogoMark` with `messages.common.appName`, which is the same source `Logo` reads.
- **Security:** OK. This is a presentational change only. The earlier v4 checks (no reason leak, only `id` and `name` in props) still hold.
- **Contract:** OK. Nothing changes from v4. `409 project_archived` matches the dependency v3. No vector set is touched.
- **Design (web):** OK.
  - The four mockup states and their strings are unchanged.
  - The mark stays `aria-hidden`. The link name stays "Archipelago, Dashboard" / "Archipelago, Дашборд", because sr-only text is part of the accessible name. WCAG 2.5.3 is moot when no text is visible, and the existing "starts with the app name" test still holds on `textContent`.
- **Ops:** not applicable.
- **Conventions:** OK. No new convention needs an ADR. F9 suggests a pattern 09 clause to promote.
- **Size and quality:** OK. The story is still small: two small layout files are added, and there are no code bodies.
- **Risk:** OK. `normal` in both the story and the spec.
