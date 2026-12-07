---
artifact_type: specification_review
story: US-03-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T09:31:06Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-10-web — Specification review

## Verdict

PASS — every story AC, C1, C2, A1, A2 and Spec-checklist item is in the spec, the design matches
mockup 18 and the US-03-04-api contract, and no rule is broken; four non-blocking points for
planning.

## Findings

| #   | Severity     | Area             | Spec location                                           | Finding                                                                                                                                                                                                                                                                                                                                                             | Fix                                                                                                                                                                     |
| --- | ------------ | ---------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Size and quality | Components → `project-goals-section.tsx` `'table'`      | The `'table'` surface is `card overflow-hidden p-0`, which is exactly `.data-table-card` (`components.css`). Pattern 09: a set used a second time is never copied; data tables sit in `card data-table-card`.                                                                                                                                                       | Plan the section's `'table'` surface as `card data-table-card`.                                                                                                         |
| F2  | non-blocking | Boundaries       | Route → `preloadGoals`; Components → `preload-goals.ts` | The preload is a Next.js data pattern, but the cited docs (`instant-navigation.md`, `streaming.md`) do not describe it. The pattern is in `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/06-fetching-data.md` → "Preloading data" (call the deduplicated read without `await` before blocking work; `React.cache` dedupes). The design matches it. | Cite that section next to `preloadGoals` in the plan.                                                                                                                   |
| F3  | non-blocking | Context          | AC-3, AC-5                                              | EPIC-02 PRJ-AC-015 ("Empty, loading and server-error states are displayed appropriately") sits next to the quoted PRJ-AC-013/014 and also binds Project Details. The packet does not quote it. It asks for nothing that GOAL-AC-42 + C1 do not already ask for, and spec AC-3/AC-5 meet it, so this is not a `context_gap`.                                         | Optionally add PRJ-AC-015 to the AC-3/AC-5 rule IDs in the plan's matrix.                                                                                               |
| F4  | non-blocking | Size and quality | Components → `goal-table.tsx`                           | Making `filters` optional for every caller weakens the Goals List, which still needs it for the Edit href.                                                                                                                                                                                                                                                          | In planning, type the props so `filters` is required when `inProject` is not set (e.g. a union on `inProject`). This fits the Open point on `GoalTableFrame` `columns`. |

## Checked

- Coverage: OK. Story AC-1..5 are spec AC-1..6, with AC-4 split as stated. C1 is in AC-5 / UI states, C2 in AC-3 / Strings, A1 in Components, A2 in Strings. Every Spec-checklist item is present, including the reuse that keeps the Goals List unchanged.
- Testability: OK. Each AC can be observed on its own. Empty (per state), loading, error and session end each have their own AC or UI-state line. `createGoalHref` is a pure util.
- Context: OK, with F3. Opened and confirmed against their sources: D-03-04 and D-03-21 (`docs/stories/epic-03/decisions.md`), PRJ-AC-013/014/029 and §4 Archived row (EPIC-02), GOAL-AC-10 and GOAL-AC-42 (EPIC-03), and design README → EPIC-03 Projects (D-02-01). Every quote under Sources is met or named Out of scope. BR-009, FR-016, §2.4 and GF-02 are met by having no Create Goal on an archived Project. D-03-11 and D-03-18 are inherited. D-03-20 is covered by `requireProject` running first.
- Faithfulness: OK. Columns, muted-line breakpoints (`lg:hidden` and `sm:hidden`, no Project text) and the header/empty-block variants match `goals.js` `table({ inProject: true })` and mockup 18. API order is kept over the mockup's `sorted()` (ADR-018). No aggregate progress.
- Boundaries: OK. `projects` imports `goals` only through `index.ts`. `goals` has no import of `projects` (grep shows none), so there is no cycle (D-03-04). The read is a server gate through `lib/api/list-goals` (ADR-019, ADR-013). There is no BFF route, failures are values (pattern 07), and the new files have one role each (pattern 08). No `'use client'` file imports `@/features/goals`, so exporting `requireGoals`/`preloadGoals` from `index.ts` adds no client leak.
- Security: OK. Reads happen on the server only, no token or cookie reaches the client, and the cache is per-request `React.cache`. Authorization stays in NestJS (a foreign `projectId` gives an empty page, and `requireProject` runs first).
- Contract: OK. `GET /api/v1/goals?view=all&projectId=` and the item fields `archived`, `status`, `priority`, `progress`, `project` exist in the US-03-04-api spec (AC-1, AC-5, D-03-22). There are no mirrored fields and no vectors.
- Design (web): OK, with F1. Mockup 18 shows three states. The README → Tables, Badges, Messages and Mobile rules are applied. Loading and error, which the mockup does not draw, follow C1. The `en` + `uk` texts of both new keys are given, the removed key is named, and so is the spec that has to change with it.
- Ops: not applicable.
- Conventions: OK. No new project-wide convention. Next.js usage is cited (F2).
- Size and quality: OK, with F1 and F4. The story is small and adds no speculative layers.
- Risk: OK. Both the story and the spec are `normal`.
