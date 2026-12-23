---
artifact_type: review
story: US-07-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T13:26:29Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-01-web — Review

## Verdict

PASS — every AC is covered by a passing test, all checks pass, and the one blocking finding of version 1 (F1) is resolved.

## Checks

Run again for this version, after the F1 edit.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; `prisma:generate` for api and web | 0 | database up, both clients generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 from cache); web 753 files, 13933 tests; api 169 files, 3781 tests; lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser` | 0 | 45 passed in one run: Chromium, Firefox, WebKit |
| `node scripts/pattern-check.mjs bbc08f7`, and `--gate` | 0 | nothing found |

`APP_ORIGIN` was served by the running `pnpm dev` of this repository's `apps/web`; nothing was started or stopped.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `dashboard/page.spec.tsx`, specs of `current-week-badge`, `week-range-gate`, `period-pills`; `dashboard.browser-spec.ts` (period kept, keyboard path); `sign-in-form/index.spec.tsx` | yes |
| 2 | `summary-gate/index.spec.tsx` (values, real zero, "<0.1%", "that week"), `get-dashboard.spec.ts`; 320 px browser checks | yes |
| 3 | `summary-gate/index.spec.tsx` (no plan with and without time, plan without time), `get-dashboard.spec.ts` | yes |
| 4 | `dashboard/layout.spec.tsx`, `unverified-banner.spec.tsx`; `dashboard.browser-spec.ts` (above the title, stays away) | yes |
| 5 | specs of `period-boundary`, `summary-fallback`, `week-range-fallback`, `page.spec.tsx`; 320 px Loading | yes |
| 6 | `summary-gate/index.spec.tsx`, `dashboard-load-error.spec.tsx`, `week-range-gate`, `require-dashboard.spec.ts` | yes |
| 7 | `dashboard-query-schema.spec.ts`, `require-dashboard.spec.ts`, `period-pills`; `dashboard.browser-spec.ts` (invalid period) | yes |

- AC-5 was also observed in the running app for version 1, with a temporary script outside the repository; the application code has not changed since. In all three browsers a click on Previous Week showed the skeletons, with no figure or range of the other week, and the pills stayed.
- Test repairs: one, recorded. 20 of 21 files match the hashes of `tests.md`; `e2e/no-horizontal-scroll.browser-spec.ts` has the hash `implementation.md` states. Its first test calls the helper, whose body is the removed block: same case, same expectation, nothing skipped.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking in version 1, **resolved** | Readability | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | The first test kept an inline copy of the new `expectNoHorizontalScroll(page)` | Done: the test calls the helper, no copy is left |
| F2 | non-blocking | Readability | `dashboard/page.spec.tsx`, `dashboard/layout.spec.tsx` | Leftover setup: the page spec still mocks `@/features/auth`, which the page no longer imports; the layout spec's `Props` has `subtitleSlot`, `title`, `count`, `locale` and `searchParams`, which it never reads | Optional: remove them with the next change of these specs |
| F3 | non-blocking | Readability | `e2e/dashboard-data.ts:12-25` | The in-page `call` helper and the Project and Goal calls repeat `e2e/archived-contribution.ts`. The plan asked for this shape, and one shared helper needs an edit of a file outside the diff | Share it when a third data helper is written |
| F4 | non-blocking | Readability | `summary-gate/summary-cards.tsx:36-65` | The Focus and Unplanned cards repeat the same "value or reason" choice for value and line | Optional: let `summaryShares` consumers map one pair; readable as it is |

Checked with nothing to report (the framework guides and the mockups were compared for version 1; file times show that only the F1 spec changed since):

- **Security and boundaries:** `get-dashboard.ts`, `body-checks.ts` and `require-dashboard.ts` are `server-only`; the token stays in the adapter; nothing is logged; the raw `period` never reaches the api; session codes go through `redirectIfSessionEnded`.
- **Contract:** path, query and the nullable fields match the dependency spec and the generated types; the body check refuses another period, bad dates, bad minutes and inconsistent shares.
- **Data access and concurrency:** one `React.cache` read per render, no write, no list that grows. That the two gates share the read is not tested (it works only in a server render, spec → Tests).
- **Framework:** the cited Next.js guides exist and the APIs used are not deprecated there.
- **Design:** order, icons, tones and texts of the cards match mockups 01 and 05 with the listed corrections.
- **§9:** `numeric text-2xl font-semibold` is also in `goal-progress.tsx`. The full sets differ (`pr-12`), and three shared tokens are below what `scripts/pattern-check.mjs` counts as a copied set (four or more; three is everyday layout); no finding.

## Promote

**P1** — `apps/web/docs/patterns/06-suspense.md` → Transitions: replace the second bullet ("A list read in a gate (no TanStack Query) …") with the text below. The index row stays.

```markdown
- A view read in a gate (no TanStack Query), whose read is uncached and session-bound, changes its
  filter with `Link`s. Search params do not remount the page: a `<Suspense>` already on screen keeps
  the old content until the new read is ready. Where the skeleton must replace it, key the
  `<Suspense>` by the parsed filter inside an outer one that awaits `searchParams` (example:
  `features/analytics/components/period-boundary/`). (US-02-02-web, Q5 a; US-07-01-web)
```

**P2** — `docs/architecture/module-map.md`, web features: replace the `analytics` row.

```markdown
| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards of the Current Plan ("—" with the reason without a plan or without time); the web computes no week and no share; the segment layout holds the page column and the Unverified banner of `auth`; later Dashboard sections follow | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D71, D-07-06, D-07-07 |
```

## For the human

- Deferred to the epic's verification pass: 1 check, `tests.md` → Deferred manual checks (AC-6, Load error at 320 px and its keyboard path).
- **WebKit `signUp` is intermittent.** It failed in two runs of version 1 of this review and passed in every run since, with no change to it; `tests.md` saw it too. The click on the Terms checkbox is reported as intercepted by `<html>`. The cause is not established. `sign-up.ts` is not part of this story, but any story's browser run can hit it, so it may deserve a small maintenance fix.
- P1 narrows what pattern 06 says today, and ADR-019 ("during a filter change the `<Suspense>` fallback replaces the list") has the same wording. Weekly Focus keeps the old week until the new one is ready (spec → Open points). Decide whether that page needs a follow-up; it is not changed here.
- The untracked `apps/web/.agents/`, `.claude/`, `.windsurf/` and `skills-lock.json` are not part of the story and should stay out of its commit.
