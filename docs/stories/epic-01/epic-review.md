---
artifact_type: epic_review
epic: EPIC-01
version: 4
status: APPROVED
verdict: PASS
reviewed_commit: 381e0132c706
base_commit: 74a41621e360
updated_at: 2026-11-24T20:16:42Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-01/backlog.md, version: 9 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: fb914d2224d7 }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: fb914d2224d7 }
  - { path: apps/web/AGENTS.md, commit: 925726dc4316 }
  - { path: apps/web/docs/web-patterns.md, commit: 363a001507e7 }
---

# EPIC-01 Authentication and User Onboarding — Epic review

## Verdict

PASS. Every check passes on `381e0132c706`. Every epic AC is delivered or deferred with a reason,
and the merge preview into `dev` is clean. This version answers the gate comment "Повторити рецензію на
381e013" (HUMAN_EPIC_ACCEPTANCE, 2026-11-24T20:12:42Z). The only commit since v3, `381e013`, adds one accurate
line to `README.md` and changes no code, so every result matches v3. All findings are
non-blocking and need a human decision or a note.

## Checks

All commands ran from the repo root on `epic/01-authentication-user-onboarding` @ `381e0132c706`
on 2026-11-24, against local PostgreSQL and Mailpit (Docker).

| Command                                                     | Exit | Result |
| ----------------------------------------------------------- | ---- | ------ |
| `git status --porcelain`                                    | 0    | Not empty, 5 entries, all workflow files: ` M docs/stories/epic-01/backlog.md`, ` M docs/stories/epic-01/decisions.md`, ` M docs/workflow/history.jsonl`, ` M docs/workflow/workflow-state.yaml`, `?? docs/stories/epic-01/epic-review.md`. None is under `apps/` or `packages/`; `README.md` is now committed (`381e013`). The accept commit carries all five. See F2. |
| `pnpm db:up`                                                | 0    | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`            | 0    | Prisma Client generated |
| `pnpm --filter @archipelago/web prisma:generate`            | 0    | Prisma Client generated (AGENTS.md §6) |
| `pnpm turbo run lint typecheck test build --force`          | 0    | 12/12 tasks, 0 cached. Lint: api reports 0 warnings and 0 errors; web eslint is clean. Typecheck is clean. Tests: api 66 files / 1200 passed; web 166 files / 2424 passed (both same as v3). Build OK, with the same 2 Turbopack `BroadcastChannel` Edge warnings from `session-channel.ts:6` and `:24` (F5). |
| `pnpm format:check`                                         | 0    | "All matched files use Prettier code style!" |
| `pnpm --filter @archipelago/api test:int`                   | 0    | 27 files / 290 passed (same as v3) |
| `pnpm --filter @archipelago/api test:e2e`                   | 0    | 19 files / 310 passed (same as v3), including the `openapi.e2e-spec.ts` drift check |
| `pnpm --filter @archipelago/web test:int`                   | 0    | 11 files / 252 passed (same as v3) |
| `pnpm --filter @archipelago/api exec prisma migrate status` | 0    | 9 migrations; "Database schema is up to date!" (dev DB, read-only) |
| `git fetch origin`                                          | 0    | `origin/dev` = `dev` = `74a41621e360` = merge base |
| `git merge-tree --write-tree origin/dev HEAD`               | 0    | Clean, tree `d7534232`, no conflicts; 41 commits ahead of `dev` = 29 story commits + 12 others (see F8) |

The local runs cover every CI step in `.github/workflows/ci.yml`: install, both `prisma:generate`, `format:check`, `lint`, `typecheck`, `test` and `build`.
`git diff --stat 363a001 HEAD` shows only `README.md | 1 +`, so no code, test, config or migration changed since v3.

**`381e013` (README).** The added line, `# Existing apps/api/.env: add THROTTLE_KEY_SECRET (openssl rand -base64 48) or the API refuses to start.`, is accurate:
`parseIdentityConfig` reads it through `requiredSecret` (`apps/api/src/modules/identity/infrastructure/identity-config.ts:281`), which throws when it is missing or shorter than the minimum, and
`apps/api/.env.example:14` already lists it with a placeholder. 48 random bytes in base64 (64 bytes of text) meet `MIN_SECRET_BYTES = 32` (`identity-config.ts:39`). The line holds no secret value, only the command to make one (AGENTS.md §7).

## Epic AC delivery

Source: the backlog v9 Coverage table, checked against the epic's AC IDs. There are no gaps:
REG 1–10, LOGIN 1–8, SES 1–12, EV 1–12, RESET 1–11, ONB 1–29, GOOG 1–12 and UI 1–8. All 31
backlog stories are `DONE`, and none is `DROPPED`. Backlog v9 changes only its feedback entry
(pins unchanged), so this table is the same as in v3.

| Epic AC        | Story                                                  | Status |
| -------------- | ------------------------------------------------------ | ------ |
| REG-AC-01      | US-01-03-web                                           | Delivered |
| REG-AC-02…06   | US-01-03-api, US-01-03-web                             | Delivered (vectors, ADR-004) |
| REG-AC-07      | US-01-03-api, US-00-01-api                             | Delivered |
| REG-AC-08      | US-01-03-web, US-00-02-web                             | Delivered |
| REG-AC-09      | US-01-03-api                                           | Delivered |
| REG-AC-10      | US-01-03-api, US-01-03-web                             | Delivered |
| LOGIN-AC-01    | US-01-01-web                                           | Delivered |
| LOGIN-AC-02    | US-01-01-api, US-01-01-web, US-00-05-web               | Delivered |
| LOGIN-AC-03…04 | US-01-01-web, US-00-03-web                             | Delivered |
| LOGIN-AC-05    | US-01-12-api, US-01-01-web, US-00-05-web               | Delivered |
| LOGIN-AC-06    | US-01-12-api                                           | Delivered |
| LOGIN-AC-07…08 | US-01-01-api                                           | Delivered |
| SES-AC-01…03   | US-01-04-api, US-01-15-web                             | Delivered |
| SES-AC-04      | US-00-02-web                                           | Delivered |
| SES-AC-05…07   | US-01-05-api, US-01-05-web                             | Delivered |
| SES-AC-08      | US-01-01-api, US-01-04-api, US-01-13-api, US-01-15-web | Delivered (D-01-24, D-01-25) |
| SES-AC-09…11   | US-01-04-web, US-01-01-api                             | Delivered (D-01-26) |
| SES-AC-12      | US-01-10-api                                           | Delivered |
| EV-AC-01…12    | US-01-06-api/web, US-01-07-web, US-01-08-web, US-01-13-api, US-01-14-api, US-00-02-api | Delivered (D-01-29…32) |
| RESET-AC-01…11 | US-01-09-api/web, US-01-10-api/web                     | Delivered (D-01-33, D-01-34) |
| ONB-AC-01…03   | US-01-03-api, US-01-03-web                             | Delivered |
| ONB-AC-04      | US-01-02-web (Skip for Now)                            | Partly delivered; Create First Project deferred → EPIC-06 (D-01-01) |
| ONB-AC-05…06   | US-01-02-web                                           | Delivered |
| ONB-AC-07…17   | —                                                      | Deferred → EPIC-06 (D-01-01, D-01-09) |
| ONB-AC-18…19   | US-01-02-web (Welcome)                                 | Partly delivered; later steps deferred → EPIC-06 (D-01-01) |
| ONB-AC-20      | US-01-02-web                                           | Delivered |
| ONB-AC-21…22   | —                                                      | Deferred → EPIC-06 (D-01-01) |
| ONB-AC-23      | US-01-02-web                                           | Delivered (D-01-23) |
| ONB-AC-24      | —                                                      | Deferred → EPIC-06 (D-01-01) |
| ONB-AC-25…28   | —                                                      | Deferred → EPIC-07 (D-01-02) |
| ONB-AC-29      | US-01-02-web                                           | Delivered |
| GOOG-AC-01…12  | US-01-16-api, US-01-17-api, US-01-11-web               | Delivered (ADR-002 Accepted) |
| UI-AC-01…04    | US-00-03-web, US-00-05-web                             | Delivered (D-01-19…22) |
| UI-AC-05       | US-00-01-web (+ every web story, web-patterns §10)     | Delivered |
| UI-AC-06       | US-00-03-web, US-01-02-web                             | Delivered |
| UI-AC-07       | US-01-02-web (Skip for Now)                            | Partly delivered; Create First Project deferred → EPIC-06 (D-01-01) |
| UI-AC-08       | —                                                      | Deferred → EPIC-06 (D-01-01, D-01-09) |

Requirements outside §5 also have an explicit home in backlog v9:

- UI-15…18 are deferred to EPIC-06 and EPIC-07.
- GOOG-08, UI-20 and the FR-045 menu shortcuts are out of scope and go to EPIC-09 (D-01-07, D-01-08).

## Findings

Previous version (v3):

| v3 # | Status | How |
| ---- | ------ | --- |
| F2 (dirty tree) | **narrowed** | `README.md` is committed; 5 workflow entries remain, no code. See F2 below. |
| F3 (`2d03a27` subject) | still open | See F3 below. |
| F5 (Edge warning) | still applies | The same 2 warnings, from `session-channel.ts:6`, `:24`. |
| F6 (Caddy log rule, no epic) | still applies | See F6 below. |
| F7 (migration review) | still applies | `381e013` touches no migration. |
| F8 (out-of-story commits) | still applies | `381e013` is a `docs` commit with no behaviour change, the same kind as the ADR and favicon commits F8 already lists as fine. |
| F9 (`provide()` typing) | still applies | The api is unchanged. |
| F10 (`apps/web/prisma.config.ts:1` comment) | still applies | The comment is still there. |
| F11 (brand link, no product source) | still open | Code unchanged. |
| F12 (`field-focus` outline) | still applies | Code unchanged. |
| F13 (`muted-foreground`/`card` 4.5 pair) | still applies | Code unchanged. |

This version:

| #   | Severity     | Part       | Where | Finding | Fix (a story to add, or the human action) |
| --- | ------------ | ---------- | ----- | ------- | ----------------------------------------- |
| F2  | Non-blocking | Commits    | working tree | The tree is not empty (see Checks). There is no code change: backlog v9, decisions v30, this review and the orchestrator's state and history, which the accept commit carries. | None: the accept commit carries them. |
| F3  | Non-blocking | Commits    | `2d03a27` | The subject `feat(web): Continue with Google buttons and flow` breaks `git.story_commit` ("story title in lowercase"). The other story subjects comply; they capitalize only proper nouns (Google, Dashboard, BFF). | Human: leave it as is, or reword it before the merge. A reword changes `reviewed_commit`, so EPIC_REVIEW would run again. |
| F5  | Non-blocking | Carry-over | D-01-35 ↔ `apps/web/src/features/auth/utils/session-channel.ts:6`, `:24` | The 2 build warnings come from `session-channel.ts`. D-01-35 names `use-signed-out-listener.ts:13` and `use-log-out.ts:23`, where they used to come from. The trace is `proxy.ts` [Middleware] / `register/route.ts` / `google/callback/route.ts` → `features/auth/index.ts` → client components → `session-channel.ts`. | Human: no action needed. The EPIC-02 story that receives D-01-35 should start from `session-channel.ts` and the barrel. |
| F6  | Non-blocking | Carry-over | `decisions.md` D-01-36 | D-01-36 does not meet the Carry-over rule "every `Hands off to` names the receiving epic", because it reads "the deployment/infrastructure work — no epic for it exists yet". The owner chose this at the backlog gate on purpose ("D-01-36 лишити"). `docs/runbooks/` still holds only `.gitkeep`. | Human: before the first production deploy, name the receiving epic or create the runbook that carries the Caddy access-log rule (NFR-004, epic §7.13). |
| F7  | Non-blocking | Security   | `apps/api/prisma/migrations/*` (9), `apps/web/prisma/migrations/*` (3) | All migrations are additive. They apply in order from scratch in `test:int` and `test:e2e`, and the dev DB reports up to date. AGENTS.md §7 still requires a separate migration review before deploy. | Human: do the migration review before the first deploy that includes them. |
| F8  | Non-blocking | Commits    | `d7e44db`, `fb914d2`, `925726d`, `363a001` | 29 commits on the branch match `feat(<layer>): … (<StoryId>)`, one per `DONE` story; the other two `DONE` stories, US-00-01-api (`f32475f`) and US-00-01-web (`3f6e8b8`), are already on `dev`. The 12 other commits: the 4 below, 4 `docs(adr)`, 3 `chore` (`e63d170` favicon, `923a5aa` and `6f60bd6` lockfiles tied to US-00-02-api and US-00-04-web) and `381e013 docs`. Four code commits outside the story flow are neither a story commit nor `fix(harness)`, and no spec or story review covers them. This epic review is their only review (details below the table). **`925726d`** (`style(web)`, 17 files) changes UI behaviour: new state tokens and variants, components moved onto them, one test assertion updated. **`363a001`** is typed `feat(web)` but has no `(<StoryId>)`. It adds a user-facing feature (F11). The other out-of-story commits on the branch are documentation and chore commits with no behaviour change: four `docs(adr)` ADR acceptances and alignments, `e63d170 chore(web)`, a favicon swap, and `381e013 docs`, the README line (see Checks). | Human: accept all four as they are; history is not rewritten. From now on, a change in behaviour goes through a story or through a `fix(<layer>)` commit tied to one. |
| F9  | Non-blocking | Fit        | `apps/api/src/common/provide.ts` | `provide(Type, [tokens])` types `inject` as `InjectionToken[]`, so the compiler no longer checks the token list against the constructor. A swapped or missing token now fails only at boot or in tests. e2e boots every module, which proves the current wiring. | Human: accept it, or later type `inject` as a tuple matched to `ConstructorParameters`. No story is needed now. |
| F10 | Non-blocking | Fit        | `apps/web/prisma.config.ts:1` | The comment "the app reads DATABASE_URL through @nestjs/config" was copied from api; `apps/web` has no NestJS (AGENTS.md §5). | Human: fix the one-line comment in the next web story or in a small chore commit. |
| F11 | Non-blocking | Delivery   | `363a001`, `components/layout/brand-link.tsx` | The header logo and app name now form one link to `/<locale>/dashboard`. No product document asks for this: the BRD FR-045 / D17, the PRD, `docs/design/README.md` and `decisions.md` say only "header with logo". AGENTS.md §5.1 says a product decision belongs to the owner and is not made in code. The owner wrote the commit and said at the gate "only update pins", so this is not a backlog gap. The link appears only in the signed-in `(protected)` shell. Onboarding and auth pages keep the plain `Logo`, so it does not bypass Welcome. | Human: confirm the behaviour. Optionally record it as a decision (D-01-38) or as a design README note, so later epics treat it as settled. |
| F12 | Non-blocking | Fit        | `apps/web/src/styles/utilities.css` `field-focus` | `925726d` moved `focus-ring` to `outline-hidden`, so forced-colors mode still draws focus. `field-focus` still starts with `outline-none`. Its replacement is a border that grows from 1px to 2px, and in forced-colors mode the system recolours that border. A field's focus there is only that 1px width change. This already existed before `925726d`, but it differs from the new §9a Focus rule's reasoning. | Human: accept it, or in a later web story switch `field-focus` to `outline-hidden` (no layout change). |
| F13 | Non-blocking | Fit        | `src/styles/theme.spec.ts`, `features/i18n/components/locale-toggle.tsx` | The inactive locale toggle is 14px `muted-foreground` text on `card`. `theme.spec.ts` asserts that pair only at 3:1, while §9a requires 4.5:1 for text. The real ratio is about 4.8:1, so it passes, but no test guards it. This already existed before `925726d`. | Human: add `['muted-foreground', 'card', 4.5]` in the next web story, or accept it. |

What v3 checked in `925726d` and `363a001`, as their only reviewer (code unchanged, still valid):

- **Interaction states (§9a) in `925726d`:**
  - `buttonVariants` is the one home of hover, pressed, focus, disabled and `aria-disabled` states. `Button keepFocus` no longer adds its own classes.
  - `ProfileMenu`, `LogOutButton`, `LocaleToggle`, `ErrorToast` close and `ResendVerification` use the shared variants.
  - `sidebar-nav.tsx` keeps its own `hover:bg-muted active:bg-pressed`, which matches §9a ("Navigation item → `sidebar-nav.tsx`").
  - A grep of `apps/web/src` finds no other ad-hoc `hover:bg-`, `active:bg-`, `hover:opacity`, `bg-[#…]` or `outline-none` state. The remaining `outline-none` uses are the documented `PasswordInput` exception, `field-focus` (F12) and a programmatically focused, non-interactive `<p>` in `registration-incomplete.tsx`.
  - Hover, pressed and focus change only color, background, underline and ring, so there is no layout shift.
  - `danger` has no surface, so the destructive text keeps its contrast. `ghost` switches to `foreground` text on its surfaces.
- **Contrast tokens:**
  - The 7 new pairs in `theme.spec.ts` pass: `primary-foreground` on `primary-hover` and on `primary-active`, `primary-active` on `card` and on `background`, `foreground` on `muted` and on `pressed`, and `destructive-active` on `card`.
  - The existing `destructive`/`card` 4.5 pair covers `danger` at rest, and `popover` = `card` = `#ffffff` covers the profile menu panel.
  - Values are semantic tokens defined in `theme.css` and mapped in `@theme`.
- **`outline-hidden`:** this is the Tailwind v4 utility (`apps/web` uses `tailwindcss ^4`). It keeps a transparent outline for forced-colors mode.
- **Changed test assertion:** `resend-verification.spec.tsx` now expects `aria-disabled:opacity-60` instead of `-50`. This follows the unified §9a Disabled rule (60% for both `disabled` and `aria-disabled`). The assertion still checks the pointer-events guard, so it does not hide a defect (AGENTS.md §6).
- **`ProfileMenu` trigger as `<Button ref={buttonRef}>`:** React 19.3 passes `ref` through `...props`. The `profile-menu.spec.tsx` AC-4 / AC-1 focus-return cases pass in this run: Escape, re-activation, and Escape from the slot.
- **`BrandLink` (`363a001`):**
  - It is one `Link` to `/${locale}/dashboard`, and the route exists in `(protected)/dashboard`.
  - Its accessible name is "Archipelago, Dashboard" / "Archipelago, Дашборд", built from the existing `appShell.nav.dashboard` key. It starts with the visible app name (WCAG 2.5.3).
  - The SVG mark is `aria-hidden`, and the link has no nested interactive element. It uses the ghost variant, with `focus-ring`.
  - It is tested in `brand-link.spec.tsx` (en/uk name and href, a single link, decorative mark, states with no layout-shift classes) and in `app-header.spec.tsx`.
  - Minor: it repeats `text-xl font-semibold`, which `Logo` already sets. This is harmless and not a finding.
- **Security:** neither commit touches `app/api`, `lib/auth`, `lib/api`, cookies or BFF code. `BrandLink` is `'use client'` and imports only `next/link`, `buttonVariants`, `useI18n`, `cn` and `Logo`.

Checked with no finding. `381e013` touches only `README.md`; `925726d` and `363a001` do not touch `app/api`, `features/auth/requests/`, `lib/*` or `apps/api`. Items marked *(re-run)* were grepped again on HEAD; the rest are unchanged since v2. They were re-checked for v3 and the code has not changed since:

- **Fit.**
  - The web calls exactly the 10 NestJS endpoints that exist (unchanged since v2).
  - *(re-run)* The 8 browser → BFF request files in `features/auth/requests/` are unchanged, and they target same-origin `/api/...` routes.
  - `openapi.e2e-spec.ts` passes.
  - Routes and redirects match D-01-13 and D-01-26 (web-patterns §2, §11), and the brand link targets the same Dashboard route.
  - Validation vectors are shared through `@archipelago/shared/validation-vectors` (ADR-004).
- **Promotion.** Settled conventions are documented:
  - `api-patterns.md` §1–§9;
  - `web-patterns.md` §2–§12, now with §9a "Interactive elements" (homes of states, `buttonVariants` variants and sizes, state rules, no layout shift, tokens and contrast, target size, semantics, keyboard, motion, and the `BrandLink` row);
  - the `apps/web/AGENTS.md` interaction-states rule;
  - `AGENTS.md` §6 (`format:check`, CI).
- **Security** (whole epic diff):
  - *(re-run)* `app/api` has 11 route files. All 8 POST handlers use `withSameOrigin`. The 3 GET handlers (`session/clear`, `google/start`, `google/callback`) are the exceptions documented in web-patterns §11. `google/callback` mentions `withSameOrigin` only in a comment explaining why it cannot apply.
  - *(re-run)* There is no `localStorage`, `sessionStorage`, `NEXT_PUBLIC_` or `dangerouslySetInnerHTML` in `apps/web/src`.
  - *(re-run)* No `'use client'` file imports `lib/auth`, `lib/api`, `lib/db`, `@/features/auth` or `@archipelago/api-client`.
  - *(re-run)* There is no `console.*` outside specs in either app.
  - There is no cross-schema access between `app` and `bff`, and protected NestJS routes use `SessionGuard` (unchanged since v2; the api is untouched).
- **Decisions.** `decisions.md` v30 has no OPEN entry; D-01-01…37 are all DECIDED. Every "needs an ADR" item has an Accepted ADR, except pagination and plural formatting, which EPIC-01 does not need.
- **Carry-over.** D-01-01 → EPIC-06, D-01-02 → EPIC-07, D-01-09 → EPIC-02/03/06, and D-01-35 and D-01-37 → EPIC-02 each name their receiving epic. For D-01-36, see F6.
- **Merge.** The preview is clean (see Checks).

## For the human

1. **Ready to merge.** No code needs to change.
2. **Decide on commit hygiene and scope (F3, F8, F11):**
   - reword `2d03a27`, or keep it;
   - accept `d7e44db`, `fb914d2`, `925726d` and `363a001` as out-of-story commits;
   - confirm the header brand → Dashboard link as a product behaviour, and optionally record it.
3. **Before the first deploy:**
   - Name a home for the Caddy access-log rule (F6, D-01-36).
   - Do the migration review (F7, AGENTS.md §7).
   - Set production values for every key in `apps/api/.env.example` and `apps/web/.env.example`. Without the web Google keys, `next start` fails through `instrumentation.ts`.
4. **Not verified by any run:**
   - **CI has never run.** The epic branch is local-only, and CI first runs when `dev` is pushed after the merge. The local build had `apps/*/.env` on disk, while CI builds with only a placeholder `DATABASE_URL`.
   - **The new interaction states in a real browser.** Tests assert classes and token contrast; nobody has looked at hover, pressed, focus or forced-colors mode in a browser. This includes the header height now that the profile trigger and brand use the 40px button height.
   - **The Unverified banner in the verifying tab's own later navigation.** From a Route Handler, `revalidatePath` only marks the Dashboard for its next server visit. The other-tab `router.refresh()` path is unit-tested only.
   - a real Google round trip;
   - the 360 px layouts in `en` and `uk` (NFR-006, covered only by class assertions);
   - bfcache restore in a real browser;
   - real SMTP delivery (Mailpit only).

   Try these with `next dev` or `next start` before accepting.
5. **Accepted residual risks** (from the story reviews, unchanged): Google `start` is unthrottled, and a Google `200` that cannot become a BFF session leaves the account created.
6. **Follow-ups for EPIC-02:**
   - D-01-35, starting from `session-channel.ts` (F5);
   - D-01-37, Suspense session reads;
   - optionally, F9 (typed `provide`), F10 (comment fix), F12 (`field-focus` outline) and F13 (`muted-foreground` 4.5 pair).
