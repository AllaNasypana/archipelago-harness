---
artifact_type: review
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:27:37Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-21-web — Review

## Verdict

PASS — every check passes, every AC has a passing test (AC-5 also has manual M1, still to be made by the human), the diff follows spec and plan, and there is no blocking finding.

## Checks

Run from the repo root against the working tree on base `53b0c78`.

| Command                                          | Exit | Result                                                                                                                    |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                                                               |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                 |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                 |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                 |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2299 tests and web 7539 tests passed; web lint 0 errors, 3 warnings (in files this story did not change) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 16 files, 293 tests passed                                                                                                |

Test repairs: 15 of the 17 test-file hashes match `tests.md`. `create-goal-form.spec.tsx` and `edit-goal-form.spec.tsx` differ. When their `DAY.uk` regex is put back to the TEST_FIRST form, both hashes match `tests.md` (`1d73abf3…`, `2571a507…`). So the only change is the selector anchor listed under `implementation.md` → Test repairs. It is technical only and changes no expectation.

## AC coverage

Paths under `apps/web/src/`.

| AC   | Test                                                                                                                                                   | Passing          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| AC-1 | `goal-fields.spec.tsx`, `date-picker.spec.tsx` (min = today), Create/Edit form dimmed-day cases                                                        | yes              |
| AC-2 | `use-date-picker.spec.tsx`, `date-picker.spec.tsx`, `date-picker-caption.spec.tsx` (value < min); `edit-goal-form.spec.tsx` past stored Deadline cases | yes              |
| AC-3 | `edit-goal-form.spec.tsx` Clear on a past Deadline; existing Create/Edit Clear cases                                                                   | yes              |
| AC-4 | adapter, route, request, outcome, hook and form specs (`en`/`uk`, `aria-invalid`, focus, no toast, stale wins); `edit-goal-strings.spec.ts`            | yes              |
| AC-5 | `goal-fields.spec.tsx` layout classes; manual M1                                                                                                       | yes; M1 not made |
| AC-6 | `use-date-picker`, `date-picker`, `date-picker-caption` in-range cases; Contributions specs green                                                      | yes              |

## Findings

| #   | Severity     | Part        | File:line                                                                      | Finding                                                                                                                                                                                                                     | Fix                                                                                                                     |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `docs/stories/epic-04/US-04-21-web/tests.md` M1                                | Manual M1 (320 px, `en`/`uk`, dimmed days, stored past day both chosen and dimmed, refusal text) has no evidence. Automated tests cover the AC-5 layout classes. Under stage-contract → Manual checks, this does not block. | The human makes M1 at HUMAN_ACCEPTANCE (see For the human).                                                             |
| F2  | non-blocking | Readability | `apps/web/src/lib/api/create-goal.ts:64-75`, `update-goal.ts:57-68`            | Each adapter now has two near-identical `if` blocks that attach `fieldErrors` for a code (`goal_name_taken` → `name`, `goal_deadline_before_today` → `deadline`).                                                           | Optional: one local `code → field` record per adapter and a single spread. Not needed now (implementation.md notes it). |
| F3  | non-blocking | Readability | `apps/web/src/components/ui/date-picker.tsx:25`, `hooks/use-date-picker.ts:16` | The two doc-comment lines that were extended are now well past the line width. Prettier does not wrap comments.                                                                                                             | Wrap each comment over two lines when this code is next touched.                                                        |

Checked and clean:

- **Boundaries and security.** The 422 is mapped only in `lib/api` (pattern 07), and `apiFailure` accepts only the listed pair. The route specs show no session change and nothing logged. Today comes from the server (D-04-16, ADR-014). Nothing was added to client code, cookies or logs.
- **Patterns.** 01: plain consts, no memo. 08: mapping in `utils/`, the primitive in `components/ui` + `hooks`, no new type outside `types.ts`. 09: no new class and no raw colour. 10: one key in both `en` and `uk`, not interpolated. 10a: `DatePicker` stays the control. 12: time is a prop.
- **Framework.** No Next.js API was added or used.
- **Scope.** All changes are under `apps/web/src`, and every changed file appears in the plan.

## Promote

- **P1** goes in `apps/web/docs/patterns/10a-form-primitives.md`, in the `DatePicker` bullet, after "Options: `min` / `max`, `clearable`, `yearSpan`.". Insert: "A chosen value before `min` stays shown, filled and dimmed, and cannot be chosen again; the calendar opens on `min`'s month with the focus on `min`, and Previous and the Selects reach back to the value's month, no further (US-04-21-web)." There is no new index entry; the topic already exists.
- **Module map**, `docs/architecture/module-map.md`, web table, row `goals`. Replace the row with:

  `| \`goals\` | Goals List page (TanStack \`useInfiniteQuery\` over BFF \`GET /api/goals\`, 50 rows with Load More, list in the \`(list)\` group layout, empty block from one server \`hasAnyGoal\` read, ADR-013/019 amendments, URL filters \`view\`/\`status\`/\`projectId\`/\`priority\`, Archived and filtered empty states, Edit row action on editable Goals), Goal Details page (read on the server; Edit; Archive and Mark as Completed (at 100%) with a confirmation dialog, Restore Goal and Reopen Goal at once, via BFF \`POST /api/goals/[id]/archive\`, \`/restore\`, \`/complete\` and \`/reopen\`, re-read by \`router.refresh()\`; a refusal by an archived Project or a Goal changed elsewhere re-reads with a \`warning\` toast; Restore disabled while the Project is archived), Create Goal page (from the list or from a Project via \`?projectId=\`) and its reusable form (\`onCreated\`, D-01-09), Edit Goal page (\`/goals/[id]/edit\`, BFF \`PATCH /api/goals/[id]\`, returns to its origin per D-03-26, archived Goal or Project → Details, \`stale_write\` banner); Create and Edit Goal read the api's today on the server (\`requireToday\`, D-04-16) as the first day of the Deadline \`DatePicker\` (an unchanged past Deadline stays, D-04-18), and the api's \`422 goal_deadline_before_today\` shows under Deadline; later Goals pages, Update Progress, Progress History | delivered | EPIC-03, 05 |`

## For the human

**Before accepting.** Make M1 (`tests.md` → Manual checks) in a real browser at 320 px width, first in `en` and then in `uk`:

1. On Create Goal, open the Deadline calendar. Check that days before today are dimmed, today has a ring, and there is no horizontal page scroll.
2. On Edit Goal for a Goal whose stored Deadline is before today, check that the closed field shows the stored date. Open the calendar: it shows today's month with the focus on today. Go Previous to the stored month: the stored day is filled and dimmed, and it reads as chosen by more than colour alone.
3. Get a refusal: open the form before midnight in the timezone of the current week, choose today, and submit after midnight. Alternatively, stub the api to return 422. The message shows under Deadline, wraps, and causes no horizontal scroll.

Take one screenshot per state and language.

**What to look at in the diff:**

- `hooks/use-date-picker.ts`: the `earliest` and `openDay` derivation. This is the only change to shared behaviour. When the value is in range, `earliest === lowest`, so the Contributions pickers are unaffected (AC-6, and their specs are green).

**Residual risk:** the selected-and-disabled stored day uses only the classes the component already had. Whether it reads clearly is what M1 step 2 checks.

**Follow-up:** US-04-15-ops re-runs the Deadline keyboard rows.
