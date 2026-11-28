---
artifact_type: review
story: US-00-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:14:26Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-10-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-10-web — Review

## Verdict

PASS — every check is green, every AC has a passing automated test, the diff follows spec and
plan, and there are no blocking findings. The manual browser check has not been made yet. The
human makes it at acceptance (see "For the human").

## Checks

Run from the repo root against base `7b1eab8` plus the untracked files.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. web: 257 files, 3808 tests passed. api: 82 files, 1505 passed. web lint: 0 errors, 2 old warnings in the projects feature |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 tests passed |
| plan Checks: `grep console.` over the new non-spec error files | — | no match (checked by reading the files) |

## AC coverage

Paths are under `apps/web/src/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `components/layout/page-error-page.spec.tsx` (block en/uk, link `/<locale>/dashboard`, no `.numeric` code, title); `app/[locale]/(protected)/error.spec.tsx` (inside `.page-column`). The shell staying is structural: the boundary sits below `(protected)/layout.tsx` (`error.md`). Manual check | yes (manual pending) |
| AC-2 | `page-error-page.spec.tsx` (pending: `aria-busy`, `aria-disabled`, icon dropped, focus kept, one call, second click and Enter ignored); `hooks/use-page-retry.spec.ts`. Real `retry()` outcomes (a) and (b) are covered only by the manual check | yes (manual pending) |
| AC-3 | `app-error-page.spec.tsx`, `app-error-boundary.spec.tsx`, `global-error-document.spec.tsx`, `app/[locale]/error.spec.tsx`, `app/global-error.spec.tsx`, `hooks/use-url-locale.spec.ts`, `features/i18n/utils/locale.spec.ts` (9 vectors), `lib/utils/reload-page.spec.ts` | yes |
| AC-4 | the three route-file specs (message and digest absent, `console.error` not called); the existing `project-list-error.spec.tsx` and `project-load-error.spec.tsx` still pass | yes |
| AC-5 | `messages.spec.ts` parity (`errorPage`); uk renders in the component specs; Tab order in `page-error-page.spec.tsx`. 360 px and visible focus: manual check | yes (manual pending) |

Test repairs: the 11 test files' SHA-256 hashes match `tests.md`, except
`hooks/use-page-retry.spec.ts`. Its change is listed under `implementation.md` → Test repairs:
one case was moved because React entangles async transitions. The file still has the three cases
`tests.md` names, and their expectations are unchanged. This is a technical repair.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness / manual | `tests.md` → Manual check | The manual check on `next build && next start` has no evidence. It is the only proof of D2 (`isPending` with the real `retry()`), D3 (`usePathname` inside `global-error`), the shell kept, 360 px and visible focus. Automated tests cover the same ACs | The human makes it at HUMAN_ACCEPTANCE (see Before accepting) |
| F2 | non-blocking | Readability | `app/[locale]/error.tsx:6`, `app/global-error.tsx:8` vs `app/[locale]/(protected)/error.tsx:7` | The three route files have two shapes: a typed `ComponentType<…>` arrow in two of them and a `function` in the third. `implementation.md` explains why (the specs pass `error`, and an unused param would warn). A reader has to work out why the shapes differ | Optional: one shared shape, e.g. `function LocaleError(_props: ErrorProps)` with the lint rule's `_` ignore pattern, if the rule allows it |
| F3 | non-blocking | Patterns §8 | `app/[locale]/(protected)/error.tsx:5` | The props type is named `ErrorProps`. Sibling route files use `<Component>Props` (`ProtectedLayoutProps`) | Rename it to `ProtectedErrorProps` |

There are no security findings. `error` is never read, rendered or logged. No token, session or
BFF call is involved. `global-error` renders without a provider, and Next has no other place to
put its error UI. Boundaries: there is no business rule, no `lib/api` change and no feature
import from `components/layout` beyond `@/features/i18n`'s `index.ts` (§8). On the framework
side, `error.md` (v16) confirms `retry`, the `error: unknown` prop type, the rule that a boundary
does not wrap its own segment's layout, `global-error` owning `<html>`/`<body>`, and React
`<title>` instead of `metadata`. On styles (§9, §9a), the change adds no new class or raw colour
and no `style={{}}`. The raw `<button>` in `AppErrorPage` uses `buttonVariants()`, which §9a
allows for a button that cannot be `Button` (no provider). React Compiler (§1): there is no
`useMemo` or `useCallback`. Scope: web layer only. The `06-suspense.md` edit is the update the
story Notes ask for.

## Promote

- **P1** — `apps/web/docs/patterns/13-browser-navigation.md`, table, a new row after "The session
  ended":
  `| The root layout or shell failed (App error Try again) | `window.location.reload()` via `reloadPage` (`lib/utils`) | A full document load re-runs `proxy.ts` and every layout; `retry()` cannot recover a failed root layout |`
  No index change: §13's one-line rule already lists the `window` cases in general terms.

## For the human

**Before accepting** (manual check F1, from `tests.md`). Run `pnpm --filter @archipelago/web build && pnpm --filter @archipelago/web start`.
The dev overlay hides the error boundaries, so use the production build. Add a temporary `throw`
in each place below, check the result, then remove it.

1. In a protected page such as `projects/page.tsx`: the shell and the Projects sidebar item stay,
   and the block shows the icon, the title, one sentence, Try again (primary) and Go to Dashboard
   (outline).
2. AC-2 (a): keep the throw and press Try again. The spinner shows with `aria-busy`, then the block
   comes back and the button is enabled again. (b): throw only on the first render, using a
   module-level flag. Try again then shows the page.
3. In `(protected)/layout.tsx`, then in an `(auth)` page such as `login/page.tsx`: the no-shell
   card with the logo, no language toggle and Try again only, which reloads the page. Check it on
   `/en/...` and `/uk/...`.
4. In `[locale]/layout.tsx`: the same no-shell card, with the text and `<html lang>` matching the
   URL's locale (`/uk/...` gives uk). This is the proof that `usePathname` works inside
   `global-error` (plan D3). If the text is always en, apply the D3 fallback.
5. Keyboard: Tab goes to Try again, then Go to Dashboard, with a visible focus ring, and Enter
   activates. At 360 px width there is no horizontal scroll. Take screenshots as evidence.

In the diff, look at `hooks/use-page-retry.ts`. Its pending state relies on React entangling our
transition with the one Next.js starts inside `retry()` (plan D2). Step 2 confirms this. If the
spinner is missing or stuck, apply the D2 contingency.

Residual risk: with the real `retry()`, a re-render that throws again must remount
`PageErrorPage` so Try again comes back enabled. Unit tests cannot prove this.

Follow-ups at acceptance, from the spec's Open points:

- Update the `apps/web/AGENTS.md` structure tree to list `error.tsx` and `global-error.tsx`.
  `AGENTS.md` is not a pattern topic, so this is the human's edit.
- F2 and F3 are optional tidy-ups.
