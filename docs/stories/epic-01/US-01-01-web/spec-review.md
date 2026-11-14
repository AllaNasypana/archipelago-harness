---
artifact_type: specification_review
story: US-01-01-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T10:52:42Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: ba721481b907 }
---

# US-01-01-web — Spec review

## Verdict

PASS. The spec covers every story AC, every clarification decision (C1–C9, A1–A3) and every
Spec-checklist item with testable ACs. It matches the dependency contract and the repository code,
and it stays inside the web/BFF boundary. The non-blocking findings below are for the planner or
for the human at HUMAN_SPEC_APPROVAL.

## Findings

| #  | Severity     | Area        | Spec location                         | Finding | Fix |
| -- | ------------ | ----------- | ------------------------------------- | ------- | --- |
| F1 | non-blocking | Boundaries  | Components; Open point 5              | `features/auth/index.ts` is already imported by `proxy.ts` and by the server-only `lib/auth/session-cookie.ts` (for `SESSION_COOKIE`). If it re-exports the `'use client'` `SignInForm` and the Zod `signInSchema`, a client component and Zod enter the proxy bundle and the server-only session module graph. The spec flags this, but the remedy is left open ("e.g."). | The plan picks one concrete layout and states it. Example: the route handler and the page import what they need through `index.ts`, and the proxy and `lib/auth` keep importing only constants, with no client component pulled into them. The plan also verifies the layout with `pnpm build`. |
| F2 | non-blocking | Design      | Strings heading                       | The spec names `messages/en.json` and `messages/uk.json`. The files are at `apps/web/src/features/i18n/messages/{en,uk}.json`, and they have no `errors` namespace yet. | The plan uses the real path and creates the `errors` namespace in both files. |
| F3 | non-blocking | Design      | UI states (Rate-limited); Accessibility | The `sr-only` sentence stays fixed at the first N, and the visible countdown is `aria-hidden`. A screen-reader user who re-reads the alert later hears the stale "30 seconds". Only the button label carries the live value. This follows A2 (announce once), but the stale number is a WCAG 2.2 "info and relationships" risk. | Optional, for the human or the plan: keep the one announcement, and give the `sr-only` text no number after it ("Please wait before trying again."). Or accept the stale value, with the button label as the live source. |
| F4 | non-blocking | Faithfulness | AC-4 (focus after `429`); S1         | AC-4 focuses the password after `429` and after unexpected failures. This extends C4, which decided focus only after `401`. The spec raises it correctly as S1 for HUMAN_SPEC_APPROVAL. | The human confirms or rejects S1 at the gate. AC-4 and AC-6 then follow that answer. |
| F5 | non-blocking | Conventions | Components (`QueryProvider`, `formatMessage`); Open point 6 | Two small project patterns are introduced: the first `QueryProvider`, and `{name}` placeholder substitution. Both are within web-patterns §5/§6/§7 and §10 (no plurals or `Intl`), so neither needs an ADR. They are new conventions for later stories. | Keep them in the HUMAN_ACCEPTANCE Promote list, as the spec already does. |
| F6 | non-blocking | Contract    | BFF and data; Response mapping        | The `200` body has four fields (`accessToken`, `accessTokenExpiresAt`, `refreshToken`, `sessionExpiresAt`, per `packages/api-client/src/generated/types.gen.ts`). The spec says "the four string fields" but never lists them, and it uses only three. `accessTokenExpiresAt` is validated and then dropped. | The plan names the four fields in the mapper test. It also notes that `accessTokenExpiresAt` is not stored, because refresh belongs to US-01-15-web. |

## Checked

- Coverage: OK. Story AC-1…5 map to spec AC-1…5. C1–C9 and A1–A3 are in AC-2…AC-7. The Spec-checklist trace is complete.
- Testability: OK. Each AC and each lettered sub-part has a named test level. AC-5 has a stated manual reason (jsdom cannot measure overflow; AGENTS.md §8.7).
- Faithfulness: OK, with F4. LOGIN-AC-01…05, LOGIN-01/02/04, UI-02 corrections and NFR-006 are faithful. Google, Remember Me, signed-out and Session Recovery are excluded per UI-02 and the backlog.
- Boundaries: OK, with F1. Tokens stay server-side. `lib/api` is the one mapper (web-patterns §7). The handler uses `withSameOrigin` (§11). The `bff` schema is touched only through `createSession`. File roles follow §8, and Zod only mirrors the validation.
- Security: OK. Same-origin guard, `X-Client-Ip` is built only by the BFF (D-01-16, US-01-12-api "Set by"), no token/user id/expiry in any response (AC-7 d), no log line, and errors are swallowed without rethrow. Cookie attributes match `session-cookie.ts`. `createSession`'s 1 s and 30-day rules match `session.ts`.
- Contract: OK, with F6. `POST /api/v1/auth/sign-in`, `X-Client-Ip`, `400`/`401`/`429` and `Retry-After` exist in the dependency spec and in the generated types. The Zod codes `is_string`/`is_not_empty`/`max_length` match the api DTO and validation pipe. Both fields name their vector sets (`signInEmailVectors`, `signInPasswordVectors`, ADR-004). The `401` narrowing follows ADR-008.
- Design (web): OK, with F2 and F3. The `sign-in-states.png` panels and the `login-page.png` registration line are used, and the corrections are listed. No app shell (UI-AC-06). All UI states are listed. Every key has `en` and `uk`, verbatim from C6. Tokens exist (`--warning`, `--warning-soft`, `.page-title`, `.page-subtitle`). The cited Next.js doc paths exist in `apps/web/node_modules/next/dist/docs/`. The `x-forwarded-for ??=` claim matches `base-server.js`.
- Conventions: OK, with F5. No log format is invented (S2/ADR-007), no plural formatting, and no timeout (Open point 3).
- Size and quality: OK. 7 ACs, at the limit, but each is a facet of the one sign-in form. No speculative layers.
- Risk: OK. `risk: high` matches the story (auth/session/BFF boundary).
