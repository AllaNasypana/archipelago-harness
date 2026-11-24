---
artifact_type: review
story: US-01-17-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-24T06:45:52Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-17-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-17-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: a6b033101dbc }
---

# US-01-17-api — Review

Diff reviewed: working tree against `a6b0331` (base commit) plus untracked files, excluding
`README.md` (not part of the story) and workflow state files.

## Verdict

PASS — every check is green, all seven spec ACs are covered by passing tests whose hashes match
`tests.md`, and the link follows the spec's Unit of Work, lock and unique-index design with no
security or boundary finding.

## Checks

Environment: local PostgreSQL + Mailpit (already running), `archipelago_test`; no DB reset.

| Command                                          | Exit | Result                                                                                                                                                                                       |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | containers up                                                                                                                                                                                |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | client generated                                                                                                                                                                             |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks successful. api: lint 0 warnings/0 errors, typecheck clean, unit 66 files / 1200 tests passed, `nest build` ok. web (cache hit, unchanged): 148 test files passed, build ok with 2 pre-existing Turbopack Edge-runtime warnings |
| `pnpm --filter @archipelago/api test:int`        | 0    | 27 files, 290 tests passed                                                                                                                                                                   |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 19 files, 310 tests passed (includes `openapi.e2e-spec.ts`)                                                                                                                                  |
| `shasum -a 256` on the 10 files in `tests.md`    | —    | all 10 match                                                                                                                                                                                 |
| `git status` on `openapi.json`, `packages/api-client`, `prisma/` | — | no change (no contract drift, no migration)                                                                                                                                       |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                       | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 | `google-sign-in.spec.ts` `link` block; `continue-with-google.spec.ts` link branch; `continue-with-google.int-spec.ts` "links a Verified account…", counter test, `link all-or-nothing` (4 steps); repository int specs (`lockLinkTarget`, `applyGoogleLink`, `invalidateUnused`); `auth-google-link.e2e-spec.ts` AC-1 | yes |
| AC-2 | unit `removePassword` true/false; int "links an Unverified account…" / "keeps the password…"; `prisma-account-repository.int-spec.ts` `removePassword`; e2e old access + refresh → `401 session_invalid`, password → `invalid_credentials`; Verified keeps password sign-in | yes |
| AC-3 | int `it.each` "a sub that is already linked ignores the claims" (another account's email; `email_verified: false`)                                                                                                                           | yes |
| AC-4 | unit `email_unverified` before lookup, `already_linked` pass-through; int `email_unverified` / `already_linked` with target snapshot unchanged and failure count 1; `prisma-external-identity-repository.int-spec.ts` rewritten; e2e rewritten byte-identical 401 refusals | yes |
| AC-5 | int "same new sub twice" and "two different new subs" (`Promise.allSettled`, reason not asserted, F1); US-01-16 race test with only the reason assertion dropped                                                                            | yes |
| AC-6 | e2e Google-created and linked-from-Unverified accounts: body equals wrong-password body, `sign_in` account counter 1                                                                                                                       | yes |
| AC-7 | e2e reset request `204` + event, `IssuePasswordResetEmail` `sent`, Mailpit link, confirm `204`, identity row unchanged, password and Google sign-in `200`                                                                                    | yes |

## Findings

| #   | Severity     | Part        | File:line                                                                  | Finding                                                                                                                                                                                         | Fix                                                                                     |
| --- | ------------ | ----------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| N1  | non-blocking | Correctness | `docs/stories/epic-01/US-01-17-api/implementation.md:1-8`                  | Front matter lacks `updated_at` and `inputs` required by `artifact-schema.md` (story artifacts). Content is otherwise accurate (green-run numbers match this review's runs).                  | Implementor adds the two fields on its next revision.                                   |
| N2  | non-blocking | Readability | `apps/api/src/workflows/registration/continue-with-google.ts:22`           | Class doc comment's first line was extended to ~170 chars instead of being re-wrapped like the surrounding lines (Prettier does not wrap comments).                                           | Re-wrap the comment at the next touch.                                                  |
| N3  | info         | Scope       | `apps/web` build log                                                       | Two Turbopack "Node.js API in Edge Runtime" warnings (`BroadcastChannel`) in `use-signed-out-listener.ts` / `use-log-out.ts`. Pre-existing, web is unchanged by this story; build exits 0.    | None here; a web story may look at it.                                                  |

Checked with no finding:

- **Boundaries:** changes stay in `modules/identity` (application ports, infrastructure adapters,
  domain reason type, module wiring) and `workflows/registration`; no cross-module repository, no
  Prisma type in a port (`LinkTarget`, `ApplyGoogleLink` are plain read models/commands); raw SQL
  only in infrastructure via `prismaClientOf(tx)`; `app` schema only; no `presentation/`,
  `contracts/`, DTO, OpenAPI or `prisma/` change.
- **Unit of Work / concurrency:** the link runs inside the existing `ContinueWithGoogle`
  transaction; `lockLinkTarget` takes `FOR UPDATE` on `users` before `clearAfterSuccess` (lock order
  `users` → client, api-patterns §9); `applyGoogleLink` is one `UPDATE … RETURNING` with
  `COALESCE` / `CASE`, matching `resetPassword`; both unique indexes map to
  `GoogleSignInFailedError` and anything else is rethrown; no outbox or email on link (C1).
- **Security:** linking requires `email_verified === true` via `creatableEmail` before any lookup
  (ADR-002 §3, BR-005); Unverified target loses its password and every session (generation bump +
  `revokeOpen`), proven end to end; refusals keep the generic `401 google_sign_in_failed` body; no
  new log line or field, no email/`sub`/token logged; no secrets.
- **Plan conformance:** rows #1–#20 implemented as planned; N1/N2 of the plan (rewritten
  `prisma-external-identity-repository` test, `FAILING_STEPS` `'user'` stub) are justified by the
  spec Ports table; `issue` refactor keeps the existing `issue` and verification tests unmodified
  and green; no stubs left (`not implemented` gone).

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §3 "Test levels and files", after the bullet starting
  "Atomicity across modules is proven…" — insert:
  `- An all-or-nothing integration test of a single-module step injects the failure into the **real** Prisma adapter, replacing only the failing method (`Object.assign(new PrismaXRepository(), { method: () => Promise.reject(failure) })`), so the earlier steps really write and the rollback is proven; it asserts the same error is rethrown, the touched rows deep-equal their snapshot and the throttle counter equals its pre-call value (US-01-17-api).`

## For the human

- Look at `GoogleSignIn.link` (`apps/api/src/modules/identity/application/google-sign-in.ts`) and
  the two raw SQL methods in `prisma-account-repository.ts`: they carry the account-takeover
  protection (password removal and session revocation for Unverified targets).
- Accepted residual risks (spec Open points, HUMAN_SPEC_APPROVAL F4): pending password-reset tokens
  of a linked Unverified account stay valid, and `IssueVerificationEmail` can still send a token
  just after a link. Both reach only the verified inbox owner.
- A Verified target also has all sessions revoked on link (spec AC-1); users signed in elsewhere
  will be signed out when they first use Google. This is by spec, worth knowing for the web story
  (US-01-11-web).
- The race tests (AC-5) do not force an interleaving; they prove the invariant under whatever
  ordering occurs, as in US-01-16-api.
