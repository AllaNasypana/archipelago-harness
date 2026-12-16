---
artifact_type: review
story: US-06-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T16:47:19Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-02-web — Review

## Verdict

PASS. Every check passes and every AC has a passing test. F1–F5a from v1 are resolved in the diff,
and no new finding comes up. Security and the BFF boundary are unchanged and sound.

## Previous findings (v1)

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `use-plan-form.ts:47-49` `useMountEffect(() => { (triggerRef.current ?? cancelRef.current)?.focus(); })` |
| F2 | resolved | `constants.ts` comment cites BR-019, WF-AC-04 |
| F3 | resolved | `post-confirm-plan.ts` uses `bffErrorCode(json) === 'stale_write'` |
| F4 | resolved | `types.ts:40` `ConfirmPlanBody = z.infer<typeof confirmPlanBodySchema>` (type import); every user still typechecks |
| F5a | resolved | `week-tab-gate/plan-form-hint.tsx` (`PlanFormHint`, local `PlanFormHintProps`, §8); `plan-form.tsx:76, 89` use it, `Info` import gone |
| F5b, F6, F7 | notes | unchanged; see For the human |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); api 158 files / 3599 tests, web 647 files / 11677 tests; build lists `ƒ /api/focus/plans/[week]` |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 376 tests (incl. `route.int-spec.ts`) |
| `node scripts/pattern-check.mjs 0d07adb` | 0 | 0 lines (21 files, 33 checked) |
| lint warnings in story files | — | none: the 3 web warnings are outside the diff (unchanged from v1) |

Test hashes (`shasum -a 256 -c` against `tests.md`): 12 of 13 match. `plan-form.spec.tsx`
differs; it was last written at 18:35, before review v1, so it is the file v1 read in full: the two
recorded repairs (`choose(…, locale)`, the localized `notifications(locale)` region name), both
technical, no `skip` / `only` / `todo`, expectations as in `spec.md`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `plan-form.spec.tsx` start state (en/uk), options, row anatomy, order, Remove focus; `weekly-plan-create.spec.tsx` open/Draft badge/focus; `use-plan-form.spec.tsx` | yes |
| AC-2 | `plan-form.spec.tsx` limits (en/uk), no duplicate; `use-plan-form.spec.tsx` max / none left | yes |
| AC-3 | `plan-form.spec.tsx` body, integer text, double press, Saving, Enter / Ctrl / Cmd; `weekly-plan-create.spec.tsx` refresh + title focus; `to-planned-attention`, `post-confirm-plan`, `parse-confirm-plan-body`, `confirm-weekly-plan`, `route.spec`, `route.int-spec` | yes |
| AC-4 | `plan-form.spec.tsx` six failure kinds, en/uk text, usable again, no resend, next press dismisses; `weekly-plan-create.spec.tsx` no refresh | yes |
| AC-5 | `plan-form.spec.tsx` warning toast before `onPlanExists`, session redirect without a toast; `weekly-plan-create.spec.tsx` toast → refresh → title | yes |
| AC-6 | `weekly-plan-create.spec.tsx` Cancel → Empty, focus Create, no fetch, reopen empty, re-read hold; `weekly-plan-empty.spec.tsx` | yes |
| AC-7 | `index.spec.tsx` read once with locale, Load error, redirect, no read elsewhere; `require-eligible-goals.spec.ts`; `list-eligible-goals.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5b | note | Styles §9 | `weekly-plan-view.tsx`, `goal-progress.tsx`, … | The same hint markup also exists in other features. | Optional: a shared `HintLine` in `components/ui`. This is a change across features, so it is the owner's call. |
| F6 | note | Correctness | `hooks/use-plan-form.ts` (`handleTriggerFocus`) | Focus after Add relies on the Select's close auto-focus reaching the trigger's `onFocus`. jsdom proves it; a real browser does not yet. | Covered by the deferred keyboard row (US-06-16-ops). |
| F7 | note | Correctness | `hooks/use-weekly-plan-create.ts` | If the own refresh after a `201` fails or still returns no plan, the form stays in Saving until a D-05-18 re-read (plan → Impact, F9). | Accepted residual risk; no change. |

Security: `POST /api/focus/plans/[week]` is `withSameOrigin`. The body is rebuilt from Zod-parsed
keys. `week` is encoded in both the client and `lib/api`. `session_*` goes to
`sessionFailureResponse`. The `201` has an empty body. `lib/api` files are `server-only`, use
`no-store` with the timeout, and never throw or log. No token reaches client code.

Contract: `confirmWeeklyPlan` and `listEligibleGoals` match the generated client and D-06-13.
Dropping `satisfies ConfirmWeeklyPlanRequestDto` is justified (C2: `plannedAttention` may be the
text as typed). This story has no shared vector set.

Framework: `route.ts` `RouteContext` and `router.refresh()` match
`01-app/03-api-reference/03-file-conventions/route.md` and `04-functions/use-router.md`.

## Promote

- **Patterns:** none.
- **P1 — module map:** in `docs/architecture/module-map.md`, the web `focus` row becomes:

| `focus` | Weekly Focus page `/weekly-focus` (US-06-19-web): `?week=<Monday>` (the current week without it) and `&tab=plan\|comparison\|history` in one Zod schema; `requireWeekView` (`React.cache`, `server-only`) reads `GET /weeks/today` and `GET /focus/planning-state` (`lib/api/get-week-planning-state.ts`) and corrects a refused `week` through `GET /weeks/of` (`redirect` replace, tab kept, D-06-06); badge, past-week banners, week control (Previous / Next from `previousWeekStart` / `nextWeekStart`, Next `aria-disabled` from the last plannable week, the `DatePicker` week calendar capped at `lastPlannableWeekEnd`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (`pending-week-focus`); the Plan tab reads `GET /focus/plans/{week}` in the gate (`requireWeeklyPlan`, `lib/api/get-weekly-plan.ts`; not on beyond, Comparison, History) and shows the Current version read-only (version badge and Needs Review beside the `h2`, confirmation time in the week's zone, rows in plan order with a Project archived / Archived / Completed badge and one warning line, Total and Not allocated from the response), or Empty with Create Weekly Plan on a plannable, non-finalized week, else "No confirmed plan"; Edit Plan only on such a week (US-06-03-web); on such a week with no plan the gate also reads every page of `GET /focus/eligible-goals` (`requireEligibleGoals`, `lib/api/list-eligible-goals.ts`; Load error on failure), and `WeeklyPlanCreate` swaps Empty for the reusable `PlanForm` (page-state draft, rows from the shared `Select`, at most 5, Cancel stores nothing; props `week`, `eligibleGoals`, `onConfirmed`, `onPlanExists`, `onCancel`, no navigation inside, D-01-09); Confirm posts `{ version: 0, goals }` through `POST /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/confirm-weekly-plan.ts`, `201` empty body), then `router.refresh()` in `useRefreshTransition` and the focus on the page title; `409 stale_write` → warning toast, then the same refresh; other failures keep the draft with an error toast (US-06-02-web); later Weekly Focus parts | delivered | EPIC-06 |

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- Open points of `spec.md` are unchanged:
  - the "All your active goals are in the plan." hint on an empty plan;
  - row stacking below `sm` (README Plan form vs Foundations → Tables).
- Enter on the Select trigger rests on the shared `useSelect` tests, not on a case of this story.
- F5b needs a decision; F6 and F7 are residual risks.
