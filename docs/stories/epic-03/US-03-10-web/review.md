---
artifact_type: review
story: US-03-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-04T10:13:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-10-web — Review

## Verdict

PASS — every check is green, every AC has a passing test, and the round-2 fix (Create Goal from
Project Details now opens with the Project selected, on the client, in the server HTML and on a
kept `/goals/create` page) is tested and in scope; the 320 px manual check (AC-6) is left for the
human.

Previous version (v1, PASS): no blocking findings. F1-F4 carried over below, unchanged.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 1986 tests; web 387 files / 6615 tests; web lint 0 errors, 3 warnings in files outside the story |
| `pnpm --filter @archipelago/web test:int` | 0 | 13 files, 275 tests |
| Test hashes vs `tests.md` | — | all 10 identical |
| Round-2 spec diffs (`create-goal-form.spec.tsx`, `goals/create/page.spec.tsx`) | — | additions only; no existing expectation changed, removed or skipped |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 list, `view=all`, Archived badge, API order, Name link, no actions | `project-goals-gate.spec.tsx`, `goal-table.spec.tsx` (`inProject`) | yes |
| AC-2 Create Goal outline/primary, href, none when archived | `create-goal-href.spec.ts`, `project-goals-section.spec.tsx`, `project-goals-empty.spec.tsx`, `project-details.spec.tsx`, `project-goals-gate.spec.tsx` | yes |
| AC-2 target preselects the Project (acceptance comment) | `create-goal-form.spec.tsx` (server HTML + hydration), `goals/create/page.spec.tsx` (client, server HTML, kept page rerendered with `?projectId=`) | yes |
| AC-3 empty Active / Archived texts | `project-goals-empty.spec.tsx`, `project-goals-gate.spec.tsx` | yes |
| AC-4 table name, col/row headers, Tab only, text status | `goal-table.spec.tsx`, `goal-table-fallback.spec.tsx` | yes |
| AC-5 parallel reads, section skeleton, inline error + Try again, redirect | `preload-goals.spec.ts`, `project-details-gate.spec.tsx`, `project-details.spec.tsx`, `project-goals-gate.spec.tsx`, `goal-table-fallback.spec.tsx`, `goal-list-error.spec.tsx` | yes |
| AC-6 `en` + `uk` keys | `project-details.spec.tsx`, i18n parity spec | yes |
| AC-6 no horizontal scroll at 320 px | manual row in `tests.md` | not made (F1) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `tests.md` → Manual check | 320 px pass (AC-6) has no evidence; class-level tests cover hide/wrap classes | Human makes it at acceptance (For the human) |
| F2 | non-blocking | Correctness | `projects/components/project-details-gate.tsx:16` | `preloadGoals` keys the cache by the URL `id`, the section gate by `project.id` from NestJS; a non-canonical id (upper-case UUID) misses the dedupe and costs one more NestJS call. Output correct | None needed now |
| F3 | non-blocking | Readability | `goals/components/goal-table.tsx:83` | Actions cell drawn on `filters` presence, the frame drops its `th` on `inProject`; the props union keeps them in step (documented deviation) | Optional: narrow on `inProject` |
| F4 | non-blocking | Readability | `project-goals-section.tsx:44`, `project-goals-empty.tsx:28` | Create Goal link (Plus + `goals.list.create` + `createGoalHref`) written twice, differing only in `variant` | Optional: leave; two uses |
| F5 | non-blocking | Scope | `goals/components/create-goal-gate.tsx`, `create-goal-form.tsx`, `goal-fields.tsx` | Outside plan → Changes; justified by the HUMAN_ACCEPTANCE comment and listed under Deviations. Same layer, `goals` feature, no new string or API | None |
| F6 | non-blocking | Readability | `create-goal-form.spec.tsx:475`, `goals/create/page.spec.tsx:48` | New test titles cite "AC-1, AC-2" of US-03-01-web, not this story's ACs; traceable through `implementation.md` → Feedback addressed | Optional: none |

Round-2 review notes (no finding):

- `key={initialProjectId ?? ''}` restarts the form only when the opening Project changes; an
  unsubmitted draft is still protected by the leave guard (pattern 08, US-02-07-web). The
  comment cites `02-guides/preserving-ui-state.md`, which exists in the installed Next.js docs.
- `Select defaultValue={project.initialId ?? ''}` equals the RHF `defaultValues.projectId`
  (`use-create-goal-form.ts:41,57`), so server HTML and RHF agree; `initialId` is set only when
  `resolveCreateGoalOrigin` found the Project among the offered ones (`kind: 'project'`), so a
  value without an option never reaches the select. Edit (`kind: 'text'`) is untouched.
- The page spec deep-mocks `@/features/goals/utils/require-active-projects`; other page specs do
  the same for `vi.mock` targets (e.g. `(auth)/login/page.spec.tsx`), pattern 12.
- Round 1 unchanged: `projects` → `goals` only through `@/features/goals` (pattern 08), no cycle;
  the read stays server-side via `lib/api/list-goals` (ADR-019, ADR-013), `preload-goals.ts` is
  `server-only`; no token or cookie reaches the client; shared classes and `ButtonLink`
  variants, no hex, no `style={{}}` (09, 09a); `en`/`uk` parity (10); `<Suspense>` and
  `next/link` as built.

## Promote

- `P1` — `apps/web/docs/patterns/06-suspense.md`, section "Signed-in pages", new bullet: "A
  section read in its own nested `<Suspense>` inside a gate's output starts its read from the
  outer gate with `preload<Resource>(...)` (`server-only`, a `void` call on the same
  `React.cache` read its `require<Resource>` uses) before the outer `await`, so both reads run
  together; the section gate then reuses the cached call. (US-03-10-web)" No index change.
- `P2` — `apps/web/docs/patterns/10a-form-primitives.md`, append to the Activity paragraph ("A
  form that navigates away after success…"): "A form whose opening value comes from a search
  param (`/goals/create?projectId=`) is keyed by that value in its gate, because Next.js keeps the
  page across a search-param change (`02-guides/preserving-ui-state.md`); a registered `Select`
  with an opening value also gets `defaultValue={value ?? ''}`, so the server HTML selects it
  before hydration. Test it with `renderToString` + `hydrateRoot` and a rerender with the new
  param. (US-03-10-web)" No index change.
- `docs/architecture/module-map.md`, web features table, `projects` row →
  `| \`projects\` | Projects pages and forms; Project Details lists the Project's Goals (every archive view, read on the server through \`@/features/goals\`, its own Suspense, inline Error with Try again) with Create Goal to \`/goals/create?projectId=\` on an Active Project | delivered | EPIC-02, 03 |`

## For the human

**Before accepting** (F1, AC-6): in a browser at 320 px width, `en` then `uk`, open Project
Details of (1) an Active Project with Goals, one of them archived; (2) an Active Project without
Goals; (3) an archived Project; (4) a Goals read failure (e.g. stop the API after the Project
renders, then Try again). Check: no horizontal page scroll; long Goal names wrap; Status and
Progress sit under the Name; the header Create Goal wraps under the title; the Archived badge
shows; the Project details render while the Goals skeleton is still visible.

Then repeat the acceptance repro (`implementation.md` → Notes for review): Goals → Create Goal,
leave without changes → an Active Project's Details → Create Goal: the Project is selected;
reload: the same Project before and after hydration.

- Look at: `goal-table.tsx` (`inProject` branches), `project-goals-gate.tsx`, and the two-line fix
  in `create-goal-gate.tsx` / `goal-fields.tsx`.
- Residual risk: F2 (an extra NestJS call for a non-canonical id in the URL); a draft on
  `/goals/create` is reset (after the leave-guard prompt) when a different `?projectId=` opens it.
- Follow-up: the keyboard-pass story of the epic should include the section's Create Goal and
  Name links.
