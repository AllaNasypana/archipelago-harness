---
artifact_type: specification_review
story: US-00-03-web
layer: web
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T12:50:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 8 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
---

# US-00-03-web — Spec review

## Verdict

PASS — spec v3 applies C7 / D-01-14 (`--primary` and `--ring` → `#c2410c`) faithfully, closes F8,
and the full re-review found no blocking issue.

## Previous findings (v2)

v2 had no blocking findings. Non-blocking status:

| #  | Status    | Evidence in spec v3                                                                                                                                                                                                                                                  |
| -- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8 | resolved  | Owner chose option (a) (C7, D-01-14). Design → Tokens/classes and Contrast change `--primary`/`--ring` to `#c2410c`, no second token; AC-4 and AC-6 gain contrast clauses; `theme.spec.ts` asserts the values and ratios; Open points → "Primary contrast (closed)". |
| F9 | still open | `components/ui` / `components/layout` importing `@/features/i18n` (through `index.ts`) remains a new cross-folder rule; carried below as F9 (non-blocking).                                                                                                          |

## Findings

| #   | Severity     | Area       | Spec location                       | Finding                                                                                                                                                                                                                   | Fix                                                                                                                      |
| --- | ------------ | ---------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| F9  | non-blocking | Boundaries | Components → "deliberate exception" | `components/ui` / `components/layout` importing `@/features/i18n` is a cross-folder rule later stories will follow.                                                                                                      | Promote it to `web-patterns.md` at HUMAN_ACCEPTANCE (AGENTS.md §8 "Promoting agreements").                               |
| F10 | non-blocking | Conventions | Design → Contrast; AC-4/AC-6       | D-01-14 binds every later web story (token value + "one orange, no second token"), but lives only in the epic's decisions.md; the theme.css comment is the only in-code trace.                                          | At HUMAN_ACCEPTANCE promote the rule (primary `#c2410c`, AA for text on/in primary, no second orange) to `web-patterns.md`. |

## Checked

- Coverage: OK — story v3 AC-1…AC-5, C1–C7, D-01-14, A1–A4 and every Spec-checklist item (incl. the new Theme item: token change + automated contrast check) are covered.
- Testability: OK — contrast clauses of AC-4/AC-6 are tested by `theme.spec.ts` reading `theme.css` (token values + WCAG ratio); AC-5 manual 360 px check and the jsdom Enter-submit fallback remain explicitly marked as not automated.
- Faithfulness: OK — v3 changes only what C7 / D-01-14 decide; the rest is unchanged from v2 (PASS). Ratios verified independently: white on `#c2410c` 5.18:1, `#c2410c` on `#f7f8fa` 4.87:1, on `#fff1ea` 4.69:1, `#dc2626` on white 4.83:1, old `#f15a24` 3.37:1.
- Boundaries: OK (F9) — no BFF, api client, session or cookie change; file roles per web-patterns §8.
- Security: OK — no endpoint, data or tokens; NFR-005 contrast now met for button label and "*" marker.
- Contract: OK — no api call, no mirrored validation rule, so no shared vector set (ADR-004).
- Design (web): OK — mockup panels, corrections A4 / NFR-007, no app shell (UI-AC-06), all UI states, `en` + `uk` for the three new keys; mockups read with the darker orange (D-01-14). Claim "old hex only in `theme.css`" verified by grep over `apps/web/src`; `--accent-foreground` already `#c2410c`.
- Conventions: OK (F10) — token change backed by D-01-14; no new token, utility or class.
- Size and quality: OK — one token value change added to layout + five primitives + one hook.
- Risk: OK — `normal` in story and spec.
