---
artifact_type: review
story: US-03-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T13:57:36Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/tests.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
verdict: PASS
---

# US-03-01-web — Review

Paths under `apps/web/src/` unless stated. Diff: `git diff 35dc2a9 -- apps packages infra .github` plus untracked files (only `apps/web`).

## Verdict

PASS — every check passes, every AC is covered by a passing test, the previous blocking finding F1 is fixed, and no new blocking finding; the D-03-19 manual check is left for the human.

Previous round (v1): **F1 resolved** — `.form-card` added to `styles/components.css` after `.card`; `create-goal-gate.tsx:15` uses `card form-card`, `create-goal-fallback.tsx:11` uses `cn('card form-card', 'flex flex-col gap-6')` (spec v3, plan 7a).

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 88 files / 1686 tests, web 318 files / 5043 tests passed; lint 0 errors, 2 existing warnings (`edit-project.spec.tsx` `_project`; moved `priority-field.tsx` `aria-invalid` on radio) |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 260 tests passed |
| plan Checks: `grep -rn "features/projects"` in `features/goals`, `components`, `lib` | 1 | no match (expected) |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 | `create-goal-form.spec.tsx`, `goal-fields.spec.tsx`, `components/ui/{select,description-field,priority-field}.spec.tsx`, `goals/create/page.spec.tsx` | yes (muted select look: manual) |
| AC-2 | `create-goal-schema.spec.ts` (imports `storedNameVectors`, `descriptionVectors`, `deadlineVectors`; request schema iterates every `deadlineVectors.reject` incl. `""`), `is-calendar-date`, `deadline-value`, `goal-resolver`, `use-create-goal-form`, `create-goal-form`, `lib/utils/form-fields` specs | yes (real `badInput`: manual) |
| AC-3 | `use-create-goal-form.spec.tsx`, `create-goal-form.spec.tsx`, `post-create-goal.spec.ts`, `to-create-goal-outcome.spec.ts` | yes |
| AC-4 | `create-goal-form.spec.tsx`, `use-create-goal-form.spec.tsx` | yes (real Tab order: manual) |
| AC-5 | `create-goal-form.spec.tsx`, `use-create-goal-form.spec.tsx` | yes |
| AC-6 | `create-goal-fallback`, `create-goal-load-error`, `create-goal-gate`, `require-active-projects`, `page` specs; existing `messages.spec.ts`, `intl-scan.spec.ts` | yes (320 px: manual) |
| AC-7 | `app/api/goals/route.spec.ts`, `lib/api/create-goal.spec.ts`, `parse-create-goal-body.spec.ts` | yes |

Test repairs: all 23 SHA-256 hashes match `tests.md` (round 3 re-recorded them after IMPLEMENTATION's three listed technical repairs, reviewed in v1: selector or held element reference, expectations kept). No unlisted change.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F2 | non-blocking | Correctness (manual) | `tests.md` → Manual check D-03-19 | Not made (no browser in IMPLEMENTATION): partial date in three browsers, real Tab order, 320 px, muted select placeholder. Automated tests cover the same ACs with a stubbed input | Human makes it at acceptance (For the human) |
| F3 | non-blocking | Readability | `features/goals/hooks/use-create-goal-form.ts:44` | The watched value `deadlineValue` shares its name with the util `deadlineValue()` (`utils/deadline-value.ts`, used via the resolver); easy to misread | Rename to `deadline` when the hook is next touched (US-03-03-web) |
| F4 | non-blocking | Correctness (manual) | `components/ui/select.tsx:13` | `has-[option[value=""]:checked]:text-muted-foreground` mutes the closed select; some browsers (Firefox, Chrome on Windows) also paint the open option list in the select's color | Check in manual step 6; if muted, give the options `text-foreground` |

Checked with no finding: BFF boundary (browser → `/api/goals` only; `lib/api/create-goal.ts` and `require-active-projects.ts` are `server-only`; type-only `@archipelago/api-client` imports); `withSameOrigin`, body rebuilt from five keys, no logging, no token in any response; `server.ts` re-exports a pure parser only (pattern 08); `components/ui` imports only `@/features/i18n`; no raw colors or `style={{}}`; `en`/`uk` parity; error codes and `expected` match the dependency spec (`409 goal_name_taken` `fieldErrors.name`, `project_archived`, 403/404/5xx → `unexpected`); no retry (ADR-016 §6); success is `router.replace` with no query invalidation (ADR-019, pattern 13); Next.js doc paths cited in the plan exist under `apps/web/node_modules/next/dist/docs/01-app/`.

## Promote

- **P1** — `docs/architecture/module-map.md`, Web features, `goals` row, replaced with:
  `` | `goals`         | Goal Details page (read on the server), Create Goal page and its reusable form (`onCreated`, D-01-09); later Goals pages and edit forms, Update Progress, Progress History | delivered | EPIC-03, 05   | ``
- **P2** — `apps/web/docs/patterns/10a-form-primitives.md`, first paragraph, after "…`Field` with `Input`, `PasswordInput` or `Textarea`": insert
  "A choice from a list is `Select` (`components/ui/select.tsx`, native, `fieldSurface`, an empty `disabled hidden` placeholder option); a date is `Input type="date"`. Fields shared by Project and Goal forms live once: `PriorityField`, `DescriptionField` (`components/ui`, the counter from `fields.descriptionCounter`) and the Zod `nameField`, `descriptionField`, `priorityField`, `PRIORITIES` (`lib/utils/form-fields.ts`). (US-03-01-web)"
- **P3** — `apps/web/docs/patterns/09a-interactive-elements.md`, table row "Text field": `Input` / `PasswordInput` / `Textarea` / `Select` (`fieldSurface`, `field-focus`).
- **P4** — `apps/web/docs/patterns/10a-form-primitives.md`, new paragraph at the end:
  "A native date input reports `""` for both an empty and a partly typed date. The form reads `validity.badInput` from the registered input at submit, in a resolver wrapper that adds `calendar_date` to the Zod errors of the same submit, so focus goes to the first failing field (`features/goals/utils/goal-resolver.ts`, D-03-19). Empty is no date. (US-03-01-web)"
- **P5** — `apps/web/docs/patterns/09-styles.md`, after the `.skeleton` line: "A page form sits in `card form-card` (`components.css`; two classes, since `@apply` takes utilities only); a form reused elsewhere renders no surface (§8). (US-03-01-web)"

## For the human

**Before accepting** (manual check of `tests.md`, no evidence yet): in Chrome, Firefox and Safari open `/en/goals/create` by URL (nothing links to it until US-03-04-web): (1) type only a month in Deadline, submit: "Enter a complete date." under Deadline, no request in the Network tab; (2) clear it, fill valid fields, submit: Goal created with no Deadline, Goal Details opens; (3) only a partial date, click a sidebar link: no dialog (accepted limit, FR-050); (4) Tab order Name, Project, Priority, Description, Deadline, Cancel, Submit; (5) 320 px: no horizontal scroll, date input inside the card; (6) Project select muted while the placeholder shows, foreground after a choice, open list readable (F4). Evidence: a screenshot per browser for step 1 and one at 320 px.

Then:

- **Git index:** IMPLEMENTATION ran `git rm --cached` on `features/projects/utils/normalize-name.ts` (a Git write, stage rule 4); `git status` still shows it staged as `D `. Harmless (the file is deleted anyway); restage at commit.
- Look at the Projects move (R2): `features/projects` only repoints imports to `components/ui/{priority-field,description-field}.tsx` and `lib/utils/{form-fields,normalize-name,description-length}.ts`; `projects.form.descriptionCounter` became `fields.descriptionCounter`. Project specs pass unchanged.
- The two older Project form-card class copies (`projects/create/page.tsx`, `edit-project-fallback.tsx`) were left as they are (spec-review F7); switching them to `form-card` is a small follow-up.
- Residual risk: the `badInput` path is proven only with a stubbed input in jsdom; the manual check is its only real-browser proof.
- Follow-ups: US-03-03-web adds `?projectId` preselection, "No active project" and the error under Project for `project_archived`; US-03-04-web adds the first link to `/goals/create`.
