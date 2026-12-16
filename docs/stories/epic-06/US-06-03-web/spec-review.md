---
artifact_type: specification_review
story: US-06-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T15:21:01Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-03-web — Spec review

## Verdict

PASS: spec v2 fixes F1, F2 and F3. Each fix is a named test case, and the rest of the spec is
unchanged. F4 and F5 stay non-blocking for the human.

## Previous findings

| #   | Status   | Check                                                                                                                                                                                                                                                                                                                    |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | resolved | `weekly-plan-view` case: `Europe/Kyiv` (UTC+2 in Nov), `2026-11-27T22:30:00Z`. The day and hour differ from UTC. `formatDateTime` (`features/i18n/utils/format-date.ts`, medium/short, plain spaces) gives exactly "Nov 28, 2026, 12:30 AM" / "28 лист. 2026 р., 00:30" (checked with Node ICU). `dateTime` is asserted. |
| F2  | resolved | `plan-table` case: each Goal name is `getByRole('link', { name })` with `href` `/{locale}/goals/{goalId}`, in both locales.                                                                                                                                                                                              |
| F3  | resolved | `beforeEach` resets the `requireWeeklyPlan` mock to `{ timeZone: 'UTC', plan: null }`. The `weekView()` fixture is `plannable: true, finalized: false`, so this is the Empty state. `StateBlock inline` renders its title as a `<p>`, so the existing cases (one `h2`, no `load-error`) still hold.                      |

## Findings

| #   | Severity     | Area        | Spec location                 | Finding                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                                                          |
| --- | ------------ | ----------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F4  | non-blocking | Design      | Strings → Reused; Open points | "Project archived" reuses `contributions.list.restriction.projectArchived` (en "Project archived", uk "Проєкт в архіві"), which matches mockup `reasonBadge`. Context → Existing code named `goals.details.projectArchived`, which is "Archived" / "Архівний" and would read as the Goal's own state. The spec's reasoning holds. | Human: (a) keep the reuse as specified; (b) add a `focus.plan` key with the same text (a second home for one string, against AGENTS DRY); (c) move the string to a shared namespace (touches contributions). |
| F5  | non-blocking | Testability | Accessibility → 320 px        | NFR-006 / epic Mobile gate at 320 px cannot be proven in jsdom.                                                                                                                                                                                                                                                                   | PLANNING marks the 320 px and keyboard rows `deferred` (stage contract → Manual checks); no spec change is needed.                                                                                           |

## Checked

- Coverage: story AC-1..AC-5 → spec AC-1..AC-5. C1 is in AC-4 and AC-5, C2 in AC-1. Every Spec-checklist item is present. OK.
- Testability: F1–F3 resolved. The error and edge cases have their own AC (AC-6, the AC-3 precedence, the AC-4 past branch). OK.
- Context: v1 opened BRD BR-019, BR-020 and BR-022, README EPIC-06 Confirmed view, Past weeks and Where the order lives, and D-06-03 and D-06-13. The quotes match their sources and the packet is unchanged since. OK.
- Faithfulness: v2 changed only Tests and Feedback addressed. Nothing invented. OK.
- Boundaries: server gate read through `lib/api` (ADR-019, pattern 07); pattern 08 roles; no `bff` change. OK.
- Security: token only via `getLiveAccessToken` in `server-only`; `session_*` redirect; nothing logged. OK.
- Contract: matches the US-06-03-api spec v2 and the generated `GetWeeklyPlanData` DTOs. No mirrored field. OK.
- Design: mockups 01, 08 and 11, departures C1 and C2, every state and `en`/`uk` key. OK; F4.
- Conventions: none invented. OK.
- Size and quality: small single-layer story. OK.
- Risk: `normal` matches the story and D-06-01. OK.
