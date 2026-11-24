---
artifact_type: review
story: US-01-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-23T11:29:30Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-08-web/tests.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-08-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
---

# US-01-08-web — Review

Diff: `git diff 6abfbdd` plus untracked files under `apps/web/src` (18 new, 23 modified). Paths
below are relative to `apps/web/` unless they start with `docs/` or the repo root. This is the
second review (v2), after the F1 loop (tests v3, implementation v3); the whole story was reviewed again.

## Verdict

PASS: every check passes, every AC is covered by a passing test, F1 is resolved, and the remaining
findings are non-blocking.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | ok |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | ok (required before web typecheck/test/build) |
| `pnpm turbo run lint typecheck test build` | 0 | `Tasks: 12 successful, 12 total`, 8 replayed from the turbo cache (unchanged inputs; web test and build ran fresh). web test: `Test Files 129 passed (129)`, `Tests 1763 passed (1763)` (`resend-verification.spec.tsx` 31 tests). api test: `52 files, 795 tests passed`. Lint/typecheck clean. `next build` ok; it lists `/[locale]/account` (`/en/account`, `/uk/account`) and `/api/account/verification-email`. The 2 Turbopack Edge-runtime `BroadcastChannel` warnings (`signed-out-listener.tsx`, `log-out-button.tsx` via `features/auth/index.ts`) are pre-existing and not caused by this diff. |
| `pnpm --filter @archipelago/web test:int` (plan Checks; DB `archipelago_bff_test`) | 0 | `Test Files 7 passed (7)`, `Tests 165 passed (165)`, incl. `verification-email/route.int-spec.ts` |
| `pnpm --filter @archipelago/api test:e2e` | — | Not run: web story, no api change |
| `git diff 6abfbdd --stat -- apps/web/src/lib/auth apps/web/src/lib/db apps/web/prisma` (plan Checks) | 0 | empty: no session/schema change |
| `grep -rn "@/features/auth'" …/use-resend-verification.ts …/resend-verification.tsx` (plan Checks) | 1 | no match: client import rule (§7) kept |
| `shasum -a 256 -c` over the 21 hashes of `tests.md` v3 | 0 | 21/21 OK |
| `prettier --check` on every new/changed `src` file | 0 | all formatted |
| grep for `console.`/`logger` in the new route, adapter and hook | 1 | none |
| Manual 360 px + keyboard-only on `/en/account`, `/uk/account` (plan Checks) | — | Not run, either here or in IMPLEMENTATION (no browser in this stage) |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 (card, badge icon + text, neutral load error) | `account-email.spec.tsx`, `(protected)/account/page.spec.tsx`, `get-account.spec.ts`, `require-account.spec.ts` | yes |
| AC-2 (resend once, loading, sent line, unexpected toast + retry, `409` refresh + focus + info toast) | `resend-verification.spec.tsx` (incl. the new en/uk "reads Loading… as part of the accessible name and sets no aria-label while pending"), `use-resend-verification.spec.tsx`, `resend-outcome.spec.ts`, `error-toast.spec.tsx`, `theme.spec.ts` | yes |
| AC-3 (countdown 60 / `Retry-After`, warning toast without number, press while waiting, fresh load enabled) | `resend-verification.spec.tsx`, `use-resend-verification.spec.tsx`, `resend-outcome.spec.ts` | yes |
| AC-4 (Verified: no resend, hint or status) | `account-email.spec.tsx` | yes |
| AC-5 (banner Go to Account + ×; verify page signed-in expired/invalid → Go to Account) | `unverified-banner.spec.tsx`, `verify-email-view.spec.ts`, `verify-email.spec.tsx` | yes |
| AC-6 (BFF: same-origin, `{ locale }` rebuilt, `X-Client-Ip`, status mapping, `endSession` on ended codes) | `route.spec.ts`, `route.int-spec.ts`, `request-verification-email.spec.ts`, `parse-resend-verification-body.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | Resolved | Correctness / a11y | `src/features/auth/components/resend-verification.tsx:25`; `src/features/auth/components/resend-verification.spec.tsx:117-175` | v1: `aria-label` while pending hid the `sr-only` "Loading…". Now `aria-label={isWaiting ? resend.label : undefined}`, which matches spec Form → Label and Accessibility. Tests v3 capture the button before the click and assert, in en and uk, no `aria-label` while `aria-busy` and an accessible name of label + `Loading…`/`Завантаження…`. The idle, after-60 s and countdown rows still pin "aria-label only while waiting". Deviation D-a is removed from `implementation.md`. | — |
| F2 | Non-blocking | Readability | `src/features/auth/components/account-email.tsx:12,28,30,34,36` | Still open: `account.emailVerified ?` repeats five times, and `size-4` is copied into both arms of a class ternary. | One module-level `STATUS` map (`{ Icon, tone, label, text }` per state), like `VIEWS` in `verify-email.tsx`. Optional. |
| F3 | Non-blocking | Readability | `src/features/auth/hooks/use-resend-verification.ts:7,9` | Still open: two separate imports from `@/features/i18n` (`useI18n` and `type Locale`). | Merge into `import { useI18n, type Locale } from '@/features/i18n'`. |
| F4 | Non-blocking | Scope | `README.md:74` (repo root) | The working tree adds a `THROTTLE_KEY_SECRET` setup note for `apps/api/.env`. It belongs to the api layer (US-01-14-api), is not in `implementation.md` and is outside this story's scope. | Keep it out of this story's commit, or have the human confirm where it goes. |
| F5 | Non-blocking | Process | `docs/stories/epic-01/US-01-08-web/story.md:6` | Still `risk: normal`, while the spec (and the orchestrator) carry `risk: high`, raised at HUMAN_SPEC_APPROVAL. Risk never goes down; the story file only lags. | Orchestrator/human: no code action. |

Checked and fine:
- **BFF boundary.** `request-verification-email.ts` starts with `import 'server-only'`. The token comes only from `getLiveAccessToken()`. The adapter sends a body rebuilt as `{ locale }` with `cache: 'no-store'` and `AbortSignal.timeout`. It never logs.
- **Route.** Wrapped in `withSameOrigin`. It uses the existing `sessionFailureResponse`. It sets no cookie and writes no `bff` row of its own.
- **Data and contract.** The email reaches the client only as a display prop of the owner's own account. Status/code mapping and `Retry-After` match `US-01-14-api/spec.md` "Errors". The client maps by `code`, never by status (§7). No shared vectors are needed (ADR-004, plan D5).
- **Strings.** `en` + `uk` for all 18 keys, verbatim from the spec.
- **Styles.** Tokens only (`info`/`info-soft` exist in `theme.css`); no raw hex, no `style={{}}`.
- **Next.js docs.** All 6 doc paths cited in spec/plan D1 exist under `node_modules/next/dist/docs/` and are not deprecated. `router.refresh()` re-renders Server Components (`04-functions/use-router.md`).
- **Plan deviations.** D-b (`icon: ''` instead of `undefined`) and D8 (`ResendLocale` from the generated client) are harmless. `ACTION_LINKS` in `verify-email.tsx` follows the `VIEWS` precedent.
- **Test integrity.** In v3 only `resend-verification.spec.tsx` changed; every earlier pending assertion is kept. The red run failed for the right reason (`aria-label` present while pending).

## Promote

- `P1` — `apps/web/docs/web-patterns.md` §11, the bullet "A protected page's Server Component
  first awaits `requireAccount(locale)`…": replace "It returns `{ fullName, emailVerified }` on
  success (US-01-07-web)," with "It returns `Account` (`{ fullName, email, emailVerified }`,
  `lib/api/get-account.ts`) on success (US-01-07-web, US-01-08-web),".
- `P2` — `apps/web/docs/web-patterns.md` §7, append to the "Error toasts" bullet: "`ErrorToastContent.tone` is `destructive`, `warning` or `info`; `info` (`border-info bg-info-soft`, `Info` icon) is for a neutral notice that is not an error. A toast shown right before `router.refresh()` or a navigation that unmounts the calling component goes through `showErrorToast` directly, not `useErrorToast`, because that hook dismisses its toast on unmount. (US-01-08-web)"
- `P3` — `apps/web/docs/web-patterns.md` §10a, append after the Log out sentence: "The Account resend button (US-01-08-web) is the second such button. It adds a `LoaderCircle` spinner and `sr-only` `common.loading` while pending, so the accessible name reads 'label Loading…' (no `aria-label` while pending), sets a constant `aria-label` only while a countdown runs, and adds `aria-disabled:pointer-events-none`. A third use moves the pattern into `Button` (e.g. a `keepFocus` option)."

## For the human

- **F1 is closed.** The fix is the single condition in `resend-verification.tsx:25`, and tests
  v3 pin it in en and uk. F2 and F3 are optional tidy-ups. F4: keep the `README.md` line out of
  this story's commit, or confirm where it belongs.
- **Look at in the diff.**
  - The `409` path in `use-resend-verification.ts:50-55`: it focuses the heading, then
    `router.refresh()`, then a direct `showErrorToast`. The lock stays set, so if the refreshed
    render were still Unverified the button would stay inert until reload. The API makes that
    unlikely, but it is accepted behavior.
  - The `TONES` refactor of `error-toast.tsx`, a shared primitive.
- **Unverified.** The manual 360 px and keyboard-only check of `/en/account` and `/uk/account` was
  never run. Run it at acceptance: no horizontal scroll, visible focus ring while waiting, a screen
  reader reads "Loading…" while pending, focus lands on the "Email" heading after a `409`.
- **`next build` overwrote `apps/web/.next`.** If `next dev` is running, restart it with
  `rm -rf apps/web/.next && pnpm --filter @archipelago/web dev`.
- **Pre-existing build warnings.** The `BroadcastChannel` Edge-runtime warnings come from
  US-01-05-web files and are not introduced here.
- **Follow-ups.** None required. FR-011 "Signed in with Google" stays with US-01-11-web/EPIC-09
  (spec Open point 7).
