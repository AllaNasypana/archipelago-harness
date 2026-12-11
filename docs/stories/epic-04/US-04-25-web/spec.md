---
artifact_type: specification
story: US-04-25-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T16:37:31Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-11T16:34:50Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-11T16:37:05Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-04-25-web — Preset the Project filter from Goal Details

## Summary

"View all in Contributions" on Goal Details links to
`/contributions?to=<today>&projectId=<P>&goalId=<G>` (D-04-34, D-04-42). The delivered filter bar
then shows the Project and the Goal set and the Goal choices narrowed, and the rows, range line
and total stay those of the Goal alone (D-04-06). The change is one link builder and one prop
threaded from the server gate to the hook. The list code, the api, the BFF and the strings do not
change.

## Acceptance criteria

- **AC-1** Given Goal Details of a Goal with Project P, when its section is populated, then
  "View all in Contributions" has the href `/<locale>/contributions?to=<today>&projectId=<P>&goalId=<G>`,
  in exactly that order with no `from`, for `en` and `uk`. Given the list at that URL, then the
  filters are `{ to, projectId: P, goalId: G }`, the date fields show From empty and To = today
  (the bar shows P and G from them), and the Goal options are "All" plus
  P's Goals only. _(D-04-34, D-04-42, D-04-04, CON-AC-35, CON-AC-36, FR-023)_
- **AC-2** Given the list at the AC-1 URL, then the range line is "Up to <today>", the same as
  for `?to=<today>&goalId=<G>`. The list and total reads carry `to`, `projectId` and `goalId`, and
  their query keys hold those parsed filters. _(D-04-06, D-04-34, CON-AC-39)_
- **AC-3** Given the list at the AC-1 URL, then its filter state is read from the URL alone, so a
  refresh or Back/Forward to that URL gives the same state; Clear filters links to the bare
  `/<locale>/contributions`, which removes both `projectId` and `goalId`. _(CON-AC-36, CON-AC-37,
  CON-AC-38, D-04-15)_
- **AC-4** Given a Goal whose Project is archived, then the link carries that Project's id (AC-1),
  and the list's Project filter shows the value P with the label "<name> (archived)" ("<name>
  (архівний)" in `uk`). _(D-04-34, design README → Filters)_
- **AC-5** Given Goal Details whose server read of the Goal returned `null`, when the section
  shows its link, then the href is `/<locale>/contributions?to=<today>&goalId=<G>` (no
  `projectId`, `to` first), the link is not hidden, and the list at that URL has the Project
  filter on "All". _(C1, D-04-42, D-04-04)_
- **AC-6** Given the section's own reads, then the total and latest reads still use
  `{ goalId, to: today }`: no `projectId` in their requests or query keys. _(D-04-26, context R3)_

## Out of scope

- Any change to how the list reads a URL. A `?goalId=…` URL without `projectId` keeps Project on
  "All"; the list never derives or rewrites (D-04-42, clarification Out of scope).
- The api, BFF routes, filter schema, filter bar, `to-filter-options`, Clear focus (D-04-15), and
  strings (R1, R5, R6). The list key already includes `projectId` (CON-AC-39), and list scoping is
  the api's (ADR-011).
- D-04-25: the link is built from the server Goal read's ids (ADR-005 lowercase), so it sends no
  malformed value; the list's own parsing is unchanged.
- FR-023's default week is not reached, because the link always has `to` (D-04-04).
- `docs/design/` (README "From Goal Details", mockup state "Only To · from Goal Details") still
  draws the D-04-04 link. D-04-34 and D-04-42 win, and stories do not write `docs/design/`.
- The keyboard re-run of the filters from Goal Details: US-04-26-ops (D-04-36 item 3).
- NFR-006 and NFR-007: no new UI, layout, token or class.
- Epic §2, §10, BR-008: the link carries the Goal's own immutable Project, so it cannot go stale
  (R2); nothing else to meet.

## Design — web

### Route

No route, page, layout or Next.js API is added or changed. The list stays URL-driven through its
existing `useSearchParams` parse
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`),
and the link stays the existing `GuardedLink`.

### Components and files

All paths are under `src/features/contributions/`. `features/goals` is unchanged (D-04-29).

| File                                                        | Change                                                                                                                                                                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/goal-contributions-href.ts`                          | `goalContributionsHref(locale: Locale, goalId: string, projectId: string \| null, today: string): string` returns `contributionListHref(locale, { to: today, projectId: projectId ?? undefined, goalId })`; doc comment cites D-04-04, D-04-42, C1 |
| `hooks/use-goal-contributions.ts`                           | `useGoalContributions(goalId: string, projectId: string \| null, today: string \| null)`: `projectId` is used only in `href`; the `{ goalId, to }` reads are unchanged (AC-6)                                                                      |
| `components/goal-contributions/goal-contributions-view.tsx` | new required prop `projectId: string \| null`, passed to the hook                                                                                                                                                                                  |
| `components/goal-contributions/goal-contributions-gate.tsx` | passes `projectId={goal?.project.id ?? null}`; no new read (R2)                                                                                                                                                                                    |

- `types.ts` (`GoalContributionsState`), `index.ts`, `server.ts` and every file of the list side
  do not change.
- Each file keeps its role (pattern 08): the href is a pure util, the hook derives, and the view
  renders.

### Form

None.

### UI states

The section's loading, empty, error and populated states are unchanged. Only the populated
state's `href` changes. The list states come from the delivered filter bar.

### Design

- `07-goal-details.html`, state "Active with contributions": the link is unchanged visually.
- `01-contributions-list.html`, state "Only To · from Goal Details": From is empty, To is today,
  and the line reads "Up to …". The Project and Goal Selects are set as in "03 Empty · filtered".
- Corrections: D-04-34 and D-04-42 override the README and mockup link.
- No new token or class.

### Strings

None new. The existing keys `contributions.goalSection.viewAll` and
`contributions.list.filters.*` (incl. `projectArchived`) are reused.

### BFF and data

- No new BFF call.
- The list at the AC-1 URL reads `GET /api/contributions` and `GET /api/contributions/total` with
  `to`, `projectId` and `goalId`, a plain AND on the api (D-04-06).
- The section reads `/total` and `/latest` with `goalId` and `to` only (D-04-26).
- No session effect.

### Accessibility

- Same link, same accessible name, same keyboard path. The filter bar's labels and "(archived)"
  text are unchanged, so status is not shown by color alone (NFR-005).
- Real-browser keyboard checks are in US-04-26-ops.

### Tests (level per AC; ADR-001)

| AC   | Proof                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | `goal-contributions-href.spec.ts`: exact href for `en` and `uk` with real UUIDs; a round trip (parse the query with `contributionFiltersSchema` via `searchParamsRecord`, rebuild with `contributionListHref`) gives the same href (R4). `use-goal-contributions.spec.tsx`: populated `href`. `goal-contributions-view.spec.tsx`: link href and the hook called with `(GOAL, PROJECT, TODAY)`. `goal-contributions-gate.spec.tsx`: view gets `goal.project.id`. `use-contribution-filters.spec.tsx`, new case `to=T&projectId=P1&goalId=G1`: `filters`, `shown` `{ from: '', to: T }`, goal option values `['', G1, G3]`                                                                                                                                                            |
| AC-2 | `contribution-range.spec.ts`: `{ to, projectId, goalId }` gives `{ kind: 'upTo', to }`, the same as `{ to, goalId }`. List half, existing: `contribution-list-query.spec.ts` "holds the parsed filters and never a cursor" (key with `projectId`, `goalId`) and `get-contribution-list-page.spec.ts` "sends the filters with the cursor, and nothing else". Total half, existing: `contribution-total-query.spec.ts` "…holds the filters (AC-4)" and "carries the key of the filters (AC-4)" (key = the parsed filters, whatever they hold) and `get-contribution-total.spec.ts` "sends all four filters and no limit, cursor or excludeId…" (`projectId`, `goalId`, `to` in the request). Rows and total being equal is the api's AND (D-04-06), tested in the api, not in the web |
| AC-3 | Same new filters-hook case: `clearHref` is `/en/contributions`, and a second render with the same search gives the same state. Stated reason (AGENTS.md §8.7) for refresh and Back/Forward: the applied filters have no source but the URL (`useSearchParams` parsed by `contributionFiltersSchema`; the only local state is an unsubmitted date draft that starts `null`), and the browser restores that URL; no manual check is planned                                                                                                                                                                                                                                                                                                                                           |
| AC-4 | Filters-hook case `projectId=P2&goalId=G2` (P2 archived), run with `it.each(['en', 'uk'])`: the Project option with value P2 has the label `Old Plan (archived)` (`en`) and `Old Plan (архівний)` (`uk`, the fixture's `OPTIONS_TEXT`), and `filters.projectId` is P2. Gate case with an archived Project: the view still gets `p-1`                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| AC-5 | Href spec: `projectId` `null` gives `/en/contributions?to=T&goalId=G`. Hook case with `projectId` `null`: that href. Gate case where `requireGoal` is `null`: the view gets `projectId` `null`. Filters-hook case `to=T&goalId=G1`: `filters.projectId` is undefined, which the existing bar maps to the Select value `''` ("All", `contribution-filter-bar.tsx`)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| AC-6 | `use-goal-contributions.spec.tsx`: the total and latest fetch URLs carry no `projectId` when one is given                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

No manual check is planned in this story.

### Existing spec expectations that change (list them in tests.md as changed)

- `utils/goal-contributions-href.spec.ts`:
  - both cases (the new signature, and the order `to, projectId, goalId`);
  - "carries only goalId and to" splits into a with-Project case and a without-Project case
    (AC-1, AC-5).
- `hooks/use-goal-contributions.spec.tsx`:
  - the `setup` call at l. 60 (new argument);
  - the hrefs at l. 98 and l. 136.
- `components/goal-contributions/goal-contributions-view.spec.tsx`:
  - the renders at l. 53 and l. 220 (new prop);
  - l. 66 `toHaveBeenCalledExactlyOnceWith(GOAL, TODAY)` becomes `(GOAL, PROJECT, TODAY)`;
  - the pass-through hrefs at l. 25, l. 76 and l. 115–120 (updated to the new form).
- `components/goal-contributions/goal-contributions-gate.spec.tsx`: the view mock gains
  `data-project-id`, asserted `p-1` in the Active case and `null` in the unreadable-Goal case.

## Open points

- The list's total key (`{ to, projectId, goalId }`) differs from the section's (`{ goalId, to }`),
  so the list does not get its total from the section's cache on arrival. The values are equal
  (D-04-06). This does not block.
- Promotion at HUMAN_ACCEPTANCE: none expected. The behaviour belongs to this feature's code.

## Feedback addressed

| Finding | Change                                                                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Tests, AC-4 row: the new filters-hook case runs for `en` and `uk` and asserts `Old Plan (archived)` and `Old Plan (архівний)`.                            |
| F2      | AC-1 and Tests, AC-5 row: the proof is `filters.projectId` undefined, with the bar's existing mapping to `''` named; AC-1 drops the Select-value wording. |
| F3      | Non-blocking, unchanged: the view spec's exact `(GOAL, PROJECT, TODAY)` assertion catches a swap; the planner may reorder the parameters.                 |
