---
artifact_type: specification_review
story: US-04-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T13:14:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-19-web — Spec review

## Verdict

PASS. v1's blocking F1 is resolved and v2 introduces no blocking issue. Four wording notes remain
for the plan; none blocks.

## Previous round

| #     | Status   | How                                                                                                                                                                                                                                                              |
| ----- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | resolved | The owner clears the stamp in a `useLayoutEffect` cleanup on hide or unmount (`preserving-ui-state.md` → Resetting stale status messages; pattern 10a → Forms under Activity). AC-5 names the return paths. Tests → AC-5 adds the `<Activity mode>` toggle spec. |
| F2–F8 | resolved | `currentWeek` naming and `href: string \| null`; the null-week rule in AC-1 with a test; the Provider requirement in Out of scope; the pattern 05 candidate in Open points; the link inside `<p>`; the gap flash in Manual; the harness line dropped.            |

## Findings

| #   | Severity     | Area         | Spec location                         | Finding                                                                                                                                                                                                                                       | Fix                                                                                                                                                      |
| --- | ------------ | ------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | AC-5 "a link to the same URL"         | Read alone, this means: on the stamped URL, click a link to that same URL. Nothing changes the search and nothing hides the tree, so the design keeps the line. A test-writer could write a test that the design cannot pass.                 | Make clear it applies only after the line was already removed by a search change or by leaving the page (e.g. "after leaving, a link back to that URL"). |
| F2  | non-blocking | Quality      | State → saved-line hook, `null` cases | "the stamp's search (or, as a fallback, pathname) differs" is muddled.                                                                                                                                                                        | State it as "the stamp's search or pathname differs from the current one".                                                                               |
| F3  | non-blocking | Boundaries   | State → `handleClose()`               | `restoreFocus(useFormDialogValue().openerRef.current)` reads as a hook call inside a handler (Rules of React, pattern 01).                                                                                                                    | Say that the hook reads `openerRef` from `useFormDialogValue()` at its top and that the handler uses it.                                                 |
| F4  | non-blocking | Faithfulness | AC-4 Close; State → `handleClose()`   | C4 names `focusPageTitle()` for "opener gone". The spec relies on `restoreFocus`'s `main h1` fallback instead. It is the same element (`PageHeader` `h1#page-title`, `tabIndex={-1}`), so behavior matches; only the wording differs from C4. | Optional: note that the `restoreFocus` fallback is the page title of C4.                                                                                 |

## Checked

- **Coverage.** OK.
  - Story AC-1…4, C1–C6, A1 and every Spec-checklist item map to spec AC-1…6.
  - Goal Details and Edit are Out of scope (R8).
- **Testability.** Each AC has its own test row: unit, hook, component, layout, Activity, route handler and adapter. Manual checks are 320 px, keyboard and screen reader. See F1.
- **Context.** OK. I opened these sources:
  - CON-AC-11 (epic l.218);
  - D-04-09 (decisions.md);
  - README → EPIC-04 → Saved outside the list, and the bullets next to it ("Refused dates", "From Goal Details");
  - ADR-014 → Web.

  All quotes match their sources, and nothing next to them binds this story. The mockup state and its note agree with C4 and AC-4.

- **Faithfulness.** OK. Each rule traces to its source:
  - the reversed pair counts as outside by plain lexical compare (D-04-02);
  - no line when `currentWeek` is `null` matches `ContributionFilterGate`, which shows no bar then;
  - the api's values are used (D-04-24, A1).

  See F4.

- **Boundaries.** OK.
  - The web computes no week (ADR-014 → Web): it compares dates only.
  - `getWeekOf` is `server-only` and never throws; a failed week read never reaches `sessionFailureResponse` (pattern 07).
  - `withSameOrigin` is kept (pattern 11).
  - File roles follow §8. `window.location` is read in a handler (pattern 13). `useSearchParams` sits inside `<Suspense>` (pattern 06).
  - The context is UI status, not server data. The Provider's precedent is noted as a pattern 05 candidate.
  - See F3.
- **Security.** OK.
  - No token or session id reaches the client; nothing is logged.
  - The answer carries only `id`, `date`, `goalId`, `projectId` and the week.
- **Contract.** OK.
  - These exist in `packages/api-client`: `ContributionResponseDto` (`date`, `goalId`, `projectId`), `GetWeekOfDateData` (`/api/v1/weeks/of`, `date`) and `WeekResponseDto`.
  - Errors `400` and `401 session_*` match US-04-02-api AC-3 and AC-5.
  - No mirrored field, so no vector set.
- **Design (web).** OK.
  - Box classes, icon, link and ghost `iconSm` Close match the mockup.
  - `ghost` takes the caller's text color, so `text-muted-foreground` on it is not an override.
  - The `success` and `success-soft` tokens exist. New contrast pairs are asserted in `theme.spec.ts`.
  - `en` and `uk` are given for 3 keys; Close reuses `contributions.form.close`.
  - These cited Next.js docs exist: `layout.md`, `preserving-ui-state.md`, `use-search-params.md`, `use-pathname.md`, `link.md`.
- **Ops.** Not applicable.
- **Conventions.** OK.
  - No new project-wide convention.
  - Follows ADR-014, ADR-019 (invalidation of `['contributions']` kept), ADR-020 (`formatCalendarDate` medium) and ADR-001.
- **Size and quality.** OK. Still one small web story. The existing specs that change are listed as contract changes: route, adapter, request and layout specs. The harness and the hook spec keep working: a `{ id }` mock gives `saved: null`.
- **Risk.** `normal` in both the story and the spec.
