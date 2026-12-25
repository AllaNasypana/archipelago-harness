---
artifact_type: review
story: US-07-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:31:00Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
---

# US-07-04-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and the diff has no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, all replayed from the cache; web 762 files, 14074 tests; api 169 files, 3781 tests. Web lint: 3 warnings, all in files outside the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser --project=webkit` (plan → Checks) | 0 | 40 passed; clicks were not refused |
| `pnpm --filter @archipelago/web test:browser` | 0 | 120 passed in Chromium, Firefox and WebKit, against the `pnpm dev` already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs 42c44cd` and `--gate` | 0 | nothing found |
| SHA-256 of the 10 test files against `tests.md` | 0 | all equal; no test repair |

## AC coverage

"ACD spec" and "Link spec" as in `tests.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | href and schema specs; ACD spec (empty form and every use, Strict Mode, slot still waiting); Link spec (by navigation with Tab, by address, page visited before); 320 px in `en` and `uk`; the existing session and `proxy.ts` specs the spec names | yes |
| AC-2 | ACD spec (focus after an earlier use of the button, dropped parameter); Link spec (Esc, re-read, Back, Forward, reload, saved line); existing `add-contribution/index.spec.tsx` (closing, saving, failed save) | yes |
| AC-3 | schema spec; ACD spec (unknown value, no Goal, failed read); Link spec (unknown value, no Goal, by address) | yes |
| AC-4 | `<Activity>` cases for the list and Goal Details owners; Link spec (unchanged by the link and by the button, changed); existing "asks on Back, and Discard closes…" | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Readability | `apps/web/e2e/add-contribution-link.browser-spec.ts`, `openDashboard` | It returns `data`, which no caller uses | Drop the return value when the file is next changed |

Examined, no finding:

- **`null` in `replaceState`** departs from web pattern 13. The approved spec names it, and Next.js
  16.4.5 `app-router.js` returns early when the given state has `__NA`. See P1.
- **Lost draft on hide.** The new close also runs if a `<Suspense>` above the owner hides it again,
  and the Goal Details owner stands inside one. The refreshes that can run with the dialog open are
  transitions (`useRefreshTransition`), and the page re-read is held while a dialog is open, so
  neither hides it.
- **Leave guard after a refused Goal.** That refresh strips the history marker, but the guard still
  listens for Back, so a changed form still asks.
- **Security.** The parameter only opens a dialog; it is parsed by Zod and never becomes a path or
  is sent to a server. No request, storage or log is added.

## Promote

- `P1` — `apps/web/docs/patterns/13-browser-navigation.md`, the bullet "`replaceState` that drops one
  query param keeps the rest and passes `window.history.state` through." is replaced by the text
  below. No index line: the rule exists.

```markdown
- `replaceState` that drops one query param keeps the rest and passes `null` as the state: Next.js
  then copies its own keys and updates `useSearchParams`. With `window.history.state` (it has `__NA`)
  Next.js skips that update, and the next `router.refresh()` puts the parameter back. (US-07-04-web)
```

- `P2` — `docs/architecture/module-map.md`, the web row `contributions` is replaced by:

```markdown
| `contributions` | Contributions List page (BFF `GET /api/contributions`, URL filters `from`/`to`/`projectId`/`goalId`, the api's current week by default, range and total from BFF `GET /api/contributions/total`); `?dialog=add` on that page, built by `addContributionHref(locale)` for other features' links, arrives with Add open, once per use: the parameter is removed from the URL at once, also when it is unknown or no Goal can receive a Contribution, and then no dialog opens (D57, US-07-04-web); Add on the list and on Goal Details is closed when its page is hidden (US-07-04-web); Add, Edit and Delete dialogs on the list (BFF `POST /api/contributions`, `PATCH` and `DELETE /api/contributions/[id]`; the week of a date from BFF `GET /api/weeks/of`), with the day-total warning in Add and Edit (D-04-28); Restore of an archived Goal or Project from a row; a row of a Completed Goal is read-only with the Completed status badge and no action, one badge per row in the D-05-26 order, and `goal_completed` on Edit or Delete locks the dialog with a text that names Reopen (D-05-16, D-05-25; `isEditableContribution`, `contributionRestriction`); the Contributions section of Goal Details with Add and, per row, the list's Edit and Delete (both owners' stale lookup reads the section's five newest entries; an Edit conflict whose entry left them closes the dialog with the error toast `contributions.edit.stale.title`, C1; a read-only row shows its badge only, no Restore; BFF `GET /api/contributions/latest`, D-04-29, D-05-17, D-05-29) | delivered | EPIC-04, 05, 07 |
```

## For the human

- **Look at** `hooks/use-add-contribution-link.ts` and `hooks/use-add-contribution-dialog.ts`: all the
  new behaviour is there.
- **To try it:** no page shows the link yet. Open `/en/contributions?dialog=add` with a Goal that can
  receive a Contribution.
- **Not observed here:** a click on a real, prefetched `Link`, and a production build in a browser.
  The browser checks use `router.push` on `pnpm dev`. US-07-05-web and US-07-06-web check the click.
- **Old wording in use:** `features/auth/hooks/use-google-sign-in-alert.ts` still passes
  `window.history.state`. After P1 it no longer matches the pattern. Whether its parameter comes back
  after a refresh was not checked; this story does not touch it.
