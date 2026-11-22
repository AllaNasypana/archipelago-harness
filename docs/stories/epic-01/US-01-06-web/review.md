---
artifact_type: review
story: US-01-06-web
layer: web
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-22T20:20:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
---

# US-01-06-web — Review

Diff reviewed: `git diff 19e0f53` plus untracked files. Everything is under `apps/web/` except `README.md` (see F2). This is the third review, run against implementation.md v4. v4 came from the HUMAN_ACCEPTANCE rejection of 2026-11-22T19:51:43Z and changed only the report. `find apps/web README.md -newer review.md` (v2) found no changed file, all 16 test hashes still match, and the 422 path was read again against the comment (see "HUMAN_ACCEPTANCE comment" below).

## Verdict

PASS: the code is unchanged since v2, every check passes again, and every AC is covered by a passing test. The rejected behaviour is what spec AC-1 and AC-5 require, not a defect. Six non-blocking findings are open (F2–F7).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` (plan Checks 1) | 0 | generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks OK, all from cache (inputs unchanged). |
| `pnpm turbo run lint typecheck test build --filter @archipelago/web --force` | 0 | 6/6 tasks ran fresh (0 cached). web: lint 0, typecheck 0, 115 test files passed, `next build` OK. The two Turbopack `BroadcastChannel` "Ecmascript file had an error" warnings come from `use-signed-out-listener.ts` and `use-log-out.ts`, which existed before this story (F6). |
| `pnpm --filter @archipelago/api test:e2e` | not run | web story with no api HTTP change |
| `pnpm --filter @archipelago/web test:int` (plan Checks 3) | 0 | 6 files, 147 tests passed |
| `shasum -a 256 -c` on the 16 hashes in tests.md v2 | 0 | 16/16 OK |
| plan Checks 5 `grep -rn requireAccount …` (exact plan command) | 1 (no match) | nothing found, as required |
| Manual (partial, from v2; code unchanged): `next start -p 3917` on the fresh build, then `curl` | n/a | `/en/verify-email?token=abc` → 200 with `Referrer-Policy: no-referrer`. `/uk/verify-email` → 200 with the header. `/en/terms` → 200 without it. `/verify-email?token=abc` → 307 to `/en/verify-email?token=abc`. The HTML has no external `src`/`href`. A POST with `Origin: https://evil.example` → 403. |
| Manual real-browser checks (plan Checks 4) | not run by this stage | implementation.md v4 reports a headless Chrome run against live web, api and Mailpit. It covered a same-origin POST passing under `no-referrer`, the `Referrer-Policy` header, the URL becoming `/en/verify-email` after 204 and 422, and every viewer × outcome except `expired`. This stage did not repeat it. Not checked anywhere: no third-party requests in DevTools. |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 ready state, no POST, proxy pass-through | `verify-email.spec.tsx` (ready, no fetch on render), `session-paths.spec.ts`, `redirect-by-session.spec.ts`, `verify-email-query-schema.spec.ts`, `page.spec.tsx`, `verify-email-gate.spec.tsx`, `verify-email-fallback.spec.tsx` | yes |
| AC-2 missing, empty or repeated token → invalid, nothing posted | `verify-email-query-schema.spec.ts`, `verify-email-view.spec.ts`, `verify-email.spec.tsx` (3 forms × 3 viewers, focus not moved) | yes |
| AC-3 verifying state, one POST, body unchanged, BFF forwards | `verify-email.spec.tsx` (double click, Enter or Space → one fetch, no `mode`), `route.spec.ts`, `lib/api/verify-email.spec.ts`, `parse-verify-email-body.spec.ts` | yes |
| AC-4 204 → Email Verified, one action chosen by session, focus | `verify-email.spec.tsx`, `verify-email-view.spec.ts`, `verify-outcome.spec.ts` | yes |
| AC-5 expired or invalid, already verified, Account line, no resend | `verify-email.spec.tsx` (both codes × 3 viewers), `verify-email-view.spec.ts`, `read-verify-viewer.spec.ts`, `get-account.spec.ts` | yes |
| AC-6 server error and Try Again, URL kept | `verify-email.spec.tsx` (6 causes, retry, heading kept while pending, refocus), `verify-outcome.spec.ts`, `lib/api/verify-email.spec.ts` | yes |
| AC-7 no-referrer, no third party, no token in logs or bodies, replaceState | `next.config.spec.ts`; `route.spec.ts` and `lib/api/verify-email.spec.ts` (console spies, bodies); `verify-email.spec.tsx` (replaceState, external src/href, `aria-hidden`). curl confirmed the header. | yes (the real-browser Origin part is manual and was not run) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking → **resolved** | File roles (web-patterns §8) | `apps/web/src/app/[locale]/(public)/verify-email/page.tsx:2` | v1: the page imported the components by deep path. It now reads `import { VerifyEmailFallback, VerifyEmailGate } from '@/features/auth';`. `page.spec.tsx` is unchanged (hash OK) and passes. | n/a |
| F2 | non-blocking, still open | Scope | `README.md:74` | The tree adds an api setup note (`THROTTLE_KEY_SECRET`). It is not part of this web story and implementation.md does not list it. | Human: commit it separately, or keep it out of the `US-01-06-web` commit. |
| F3 | non-blocking, still open | Readability (DRY) | `page.tsx:7`, `components/verify-email.tsx:12`, `hooks/use-verify-email.ts:27` | `Promise<Record<string, string \| string[] \| undefined>>` is written three times. | Optional: add one named type in `features/auth/types.ts`, or derive the hook parameter from `VerifyEmailProps['query']`. |
| F4 | non-blocking, still open | Readability (naming) | `components/verify-email-fallback.tsx:3` | The props are an inline `{ locale: Locale }` instead of a named `VerifyEmailFallbackProps`. | Optional rename. |
| F5 | non-blocking, still open | Readability | `components/verify-email.tsx:52` | A nested ternary picks the button label. | Optional: the hook could return the label key. |
| F6 | non-blocking (pre-existing), still open | Build | `features/auth/index.ts` → `proxy.ts` | Turbopack warns that `BroadcastChannel` is not supported in Edge. `proxy.ts` imports `index.ts`, which re-exports client components, and this story adds two more such exports. | Follow-up story: a server or proxy-only entry point. |
| F7 | non-blocking, new | Report accuracy | `docs/stories/epic-01/US-01-06-web/implementation.md` (head of the body) | v4 opens with "Result: `BLOCKED`" and asks the human which viewer they were in. The human has since answered (a stale tab, behaviour as specified), so that line and its request are out of date. No code is affected. | Orchestrator or human: note the answer when the story is accepted. No re-run is needed. |

### HUMAN_ACCEPTANCE comment (2026-11-22T19:51:43Z), checked against the code

The comment said that a 422 still shows the Verify Email button and a success message. The code does not do that:

- `utils/verify-outcome.ts` maps `422` + `verification_link_expired` / `verification_link_invalid` to `expired` / `invalid`, and anything else to `server_error`.
- `utils/verify-email-view.ts` returns `action: 'verify'` only while there is no outcome (`ready`). Once a 422 outcome exists, the button is gone. A signed-in viewer with a verified email gets `already_verified` + `continue`. Every other viewer gets `expired` or `invalid` + their action.
- `hooks/use-verify-email.ts` keeps the lock after a 422 and releases it only on `server_error`.
- The human's observation matches the approved spec: AC-1 shows the Verify Email button for every non-empty token before any POST (EV-AC-04, D-01-29). AC-5 shows Email Already Verified (success icon) for a signed-in, verified viewer after a 422 (EV-AC-11, D-01-30). This is not a `test_gap` or an `implementation_issues` case. If the product owner wants different behaviour, that is a spec change.

Re-checked with no new finding (the code is unchanged from v2):

- **Boundaries:**
  - No NestJS rule is re-implemented.
  - `lib/api/verify-email.ts` and `read-verify-viewer.ts` start with `import 'server-only'`.
  - Client modules import within the feature by relative path, not through `index.ts`.
  - No `bff` schema or session change.
- **Security:**
  - The route uses `withSameOrigin` (403 confirmed by curl), rebuilds `{ token }` from the parsed field, sets no cookie, logs nothing and sends no `Authorization`.
  - The adapter never throws, logs or retries, and it uses a timeout signal.
  - Only two display booleans reach the client.
  - The page has no `requireAccount` or `redirect`.
- **Contract:**
  - The calls match the US-01-06-api spec: 204; 422 `verification_link_expired` / `verification_link_invalid`; 400 `validation_failed` → invalid (C7).
  - Imports from `@archipelago/api-client` are type-only.
  - No shared vectors are needed.
- **Framework:** these were verified in v1 against `apps/web/node_modules/next/dist/docs/01-app/`, and no new API was added since: `headers()` in `next.config.ts`, `searchParams` as a Promise with `use()`, `generateMetadata`, Route Handler `POST`, and `history.replaceState`.
- **Styles and strings:**
  - `.status-icon` is defined in `components.css` and has two uses.
  - Only tokens: no hex values, no `style={{}}`.
  - `en`/`uk` parity test passes.
- **Plan conformance:**
  - The diff follows plan rows 1–24 and D1–D5.
  - No stubs are left.

## Promote

Apply at HUMAN_ACCEPTANCE (spec OP-5):

- `P1`: `apps/web/docs/web-patterns.md` §2, the `PUBLIC_PATHS` list. Replace "`/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`" with "`/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`, `/verify-email`".
- `P2`: `apps/web/docs/web-patterns.md` §9, append the bullet: "- A round state icon above a page heading uses `.status-icon` (`components.css`: size, centring, `rounded-full`, no color); the caller adds the token pair with `cn()`, e.g. `cn('status-icon', 'bg-success-soft text-success')`. A decorative state icon is `aria-hidden` and the heading text names the state, so its pair is not asserted in `theme.spec.ts` (WCAG 1.4.11). (US-01-06-web)"
- `P3`: `apps/web/docs/web-patterns.md` §11, append the bullet: "- A public page that adapts to the visitor but must never redirect (Verify Email) reads the viewer with a server-only helper that calls `getAccount()` and maps every failure to signed out (`readVerifyViewer`: no `requireAccount`, no `redirect`, no `endSession`, no `headers()`, never throws). It runs in a Suspense-wrapped async Server Component and passes only display booleans to the client. (US-01-06-web, C8)"
- `P4`: `apps/web/docs/web-patterns.md` §2, append after the rules list: "- Per-page security response headers live in `next.config.ts` `headers()` (e.g. `Referrer-Policy: no-referrer` for `/:locale/verify-email`), tested in `apps/web/next.config.spec.ts` (included in the unit Vitest config). (US-01-06-web)"

## For the human

- **Rejection of 2026-11-22T19:51:43Z:** the code shows the specified behaviour (see "HUMAN_ACCEPTANCE comment"). Before accepting, hard-reload a fresh Mailpit link once to rule out the stale tab. If you want the page to check the token on load, or to drop Email Already Verified after a 422, that changes spec AC-1 and AC-5 (D-01-29, D-01-30) and needs a spec revision.
- **Manual browser checks (plan Checks 4).** implementation.md v4 reports a headless Chrome run. This stage did not repeat it, and it covered neither DevTools third-party requests nor the `expired` path. With api + web running, open a Mailpit verification link and check three things:
  1. The POST `/api/auth/verify-email` carries the real `Origin` under `no-referrer` and does not get `403 origin_not_allowed`.
  2. After the result, the address bar shows `/en/verify-email`.
  3. DevTools shows no third-party request.

  curl on the production build already confirmed the header, the redirect, the cross-origin 403 and that the HTML has no external `src`/`href`.
- **README.md (F2):** outside this story's scope. Decide whether it goes into this commit.
- **Optional cleanups:** F3–F5.
- **Accepted residual risks, carried from spec and plan:**
  - A stale cookie shows Go to Login (OP-1).
  - A refresh or locale toggle after a result shows the missing-token state (OP-2).
  - The token in the GET URL can appear in `next dev` and Caddy access logs (OP-3, needs an infra task).
  - «Акаунт» vs «Обліковий запис» wording in the api email (OP-4).
  - The viewer can be stale (OP-6).
  - Before a result, the locale toggle adds a second history entry that keeps the token (plan F3.1).
  - The button uses native `disabled` while verifying, not §10a `aria-disabled` (D6).
- **Follow-up:** keep client re-exports in `features/auth/index.ts` out of what `proxy.ts` imports (F6).
