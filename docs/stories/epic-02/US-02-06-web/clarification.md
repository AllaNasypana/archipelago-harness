---
artifact_type: clarification
story: US-02-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T21:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
---

# US-02-06-web — Clarification

## Questions

### Q1 [acceptance] — How the layout ACs are verified

- **Status:** answered
- **Question:** AC-1 (left edge, card width), AC-3 (no divider) and AC-5 (no horizontal scroll at 360 px) are layout facts jsdom cannot check, and ADR-001 queries components by role and name, not by class. How is each verified?
- **Why it matters:** A manual check counts only with evidence; the spec and the plan's AC → test matrix must name the method per AC.
- **Recommended:** AC-2 and AC-4 automated (back link role, name and `href` in both locales; existing specs unchanged). AC-1 and AC-5 manual at HUMAN_ACCEPTANCE (≥ 1440 px next to `/en/projects/<id>` against mockup 02 Default, then 360 px; screenshots). AC-3: either the same manual check, or one structural assertion that the actions container has no `border-t` (an accepted exception to ADR-001).
- **Answer:** "Тест на клас (Recommended)"
- **Decision:** AC-2, AC-4 automated; AC-3 automated by one structural assertion (actions container without `border-t`, accepted exception to ADR-001); AC-1 and AC-5 manual at HUMAN_ACCEPTANCE with screenshots (≥ 1440 px next to `/en/projects/<id>` against mockup 02 Default; 360 px).

## Decisions

- C1 (Q1): AC-3 by a class assertion; AC-1, AC-5 manual with screenshots; AC-2, AC-4 automated.

## Assumptions

- Repository answers R1–R7 of `context.md` stand (not vetoed); in particular R1: the back link reuses `appShell.nav.projects`, no new key.

## Out of scope

- Any behavior, validation, submit or api change (AC-4).
- The stale toast line in `docs/design/README.md` (drift; design-doc follow-up).
- The Projects list page the back link opens (US-02-02-web); its landing is checked there.

## Needs an ADR

- None.

## Spec checklist

- Page column `mx-auto flex w-full max-w-6xl flex-col gap-6` (home chosen at PLANNING, R7: inline, `create/layout.tsx` or `projects/layout.tsx`); card `w-full max-w-3xl p-6 sm:p-8`.
- Back link above the title: `Link` + `link` utility + `arrow-left` icon (`aria-hidden`), label `appShell.nav.projects`, `href` `/<locale>/projects` (R1–R3); subtitle kept (R4).
- Remove the divider classes from the `CreateProjectForm` actions; order and responsive classes unchanged (R5, R6).
- Tests: back link role, name and `href` in `en`/`uk`; actions container without `border-t` (C1); existing create specs unchanged (AC-4).
- Manual checks at HUMAN_ACCEPTANCE: AC-1 wide viewport vs mockup and Details, AC-5 360 px; screenshots (C1).

## Story changes

- Strings line: "Strings: `en` + `uk` for the back link only." → "Strings: none new; the back link reuses `appShell.nav.projects` (R1)."
- AC-1 add at the end: Checked manually at acceptance (wide viewport, screenshot).
- AC-5 add at the end: Checked manually at acceptance (360 px, screenshot).
