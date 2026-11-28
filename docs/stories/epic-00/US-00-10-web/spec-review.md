---
artifact_type: specification_review
story: US-00-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T21:03:57Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-10-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-10-web — Spec review

## Verdict

PASS — the three blocking findings of version 1 are resolved; what remains is two non-blocking
notes for PLANNING.

## Previous blocking findings

| #   | Status   | Where it is met                                                                                                                                           |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `usePageRetry` row: `handleRetry` returns while pending (transition and fallback flag); UI state Retrying; AC-2 tests (second click, Enter)               |
| F2  | resolved | `global-error.tsx` imports fonts/css and passes `className`; `GlobalErrorDocument` alone owns `<html>`/`<body>`; one non-context hook per component       |
| F3  | resolved | Tests AC-4: the three route-file default exports rendered with an `Error` carrying message and digest; neither text in output, `console.error` not called |

## Findings

| #   | Severity     | Area        | Spec location                           | Finding                                                                                                                                                                                                                                                                                 | Fix                                                                                                                                                          |
| --- | ------------ | ----------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F7  | non-blocking | Coverage    | Components → `lib/utils/reload-page.ts` | A2 says the reload is called "from a hook"; the spec uses a `lib/utils` helper passed by reference. Pattern 13 allows "a hook or a `utils/` helper", and §8 puts helpers for `components/layout` in `src/lib/utils`, so the intent of A2 (pattern 08) is met. Only the wording differs. | None needed; PLANNING keeps the helper and the pattern 13 row proposed at HUMAN_ACCEPTANCE names "a `utils/` helper".                                        |
| F8  | non-blocking | Testability | Components → `use-page-retry.ts`        | The fallback flag is "cleared on boundary re-render"; whether a failed `retry()` remounts the error component or re-renders it with a new `error` decides how the flag clears. AC-2's "block returns, button enabled" depends on it and is only a manual step.                          | PLANNING states the clearing trigger (remount resets state, or a key/`error` change) once the `isPending` check (A1) is done, and keeps the manual step (a). |

## Checked

- Coverage: OK (F7) — story AC-1..5, C1, D-02-21, A1–A4 and every Spec-checklist item are in the
  spec; Out of scope matches the clarification.
- Testability: OK (F8) — every AC has a named spec or manual step; error and retry-failure cases
  have their own steps.
- Context: OK — every Sources quote is met or named Out of scope (NFR-007, ADR-001 note). Quotes
  verified against source this round: D-02-21 (`docs/stories/epic-02/decisions.md`), design README
  System pages "One block, two frames", "Shell or not", "Actions", "Error is not the load-error
  state" (`docs/design/README.md` lines 99–113); nothing adjacent binds the story ("Access Denied
  changes a built rule" belongs to US-00-11-web).
- Faithfulness: OK — copy (en/uk), icons `circle-alert` / `refresh-cw`, tone
  `bg-muted text-destructive` and the spinner replacing the icon match mockup 03; nothing beyond
  story ACs and decisions.
- Boundaries: OK — no business rule, no BFF call; route files only compose (§8); `components/layout`
  imports only `@/features/i18n` index, never `@/app/*`; `src/hooks` imports the i18n index only;
  nesting matches `error.md` (an `error.js` does not wrap its own segment's layout; `global-error`
  owns `<html>`/`<body>`, styles and fonts; React `<title>` instead of `metadata`; `retry` is the
  stable prop since v16.3.0).
- Security: OK — `error` is never read, rendered or logged (A3, NFR-004, ADR-007, AGENTS.md §7); no
  cookie or CSRF effect.
- Contract: OK — no api call, no `depends_on`, no mirrored field.
- Design (web): OK — Page error, Retrying, Retry fails/works, App error; shell rule (D-02-19),
  frame without toggle (D-02-21), actions per README, " · " title, `en` + `uk` for all five
  `errorPage` keys; `notFound.goToDashboard` exists in both message files.
- Ops: n/a (web).
- Conventions: OK — no new project-wide convention; the pattern 06 line, pattern 13 row and the
  `apps/web/AGENTS.md` tree follow story Notes and A2.
- Size and quality: OK — one small story; no code beyond signatures.
- Risk: OK — `normal` in story and spec.
