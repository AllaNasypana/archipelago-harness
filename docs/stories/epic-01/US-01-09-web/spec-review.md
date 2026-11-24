---
artifact_type: specification_review
story: US-01-09-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T14:30:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
---

# US-01-09-web — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C4, Q5) and Spec-checklist item is in the spec.
Every api call, field, code and header matches US-01-09-api, and the design follows
web-patterns §2/§7/§8/§10a and D-01-20. The findings below are clarity fixes only and none of
them blocks the story.

## Findings

| #  | Severity     | Area         | Spec location                                   | Finding                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                         |
| -- | ------------ | ------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 | non-blocking | Quality      | Components → `email-field.ts`                   | `.refine(EMAIL_PATTERN.test, 'is_email')` passes an unbound `RegExp.prototype.test`, which throws `TypeError` when called. `register-schema.ts` uses `(value) => EMAIL_PATTERN.test(value)`.                                                                                                     | Use the arrow form from `register-schema.ts`. The extraction must leave behavior byte-identical.                                                                          |
| F2 | non-blocking | Testability  | Components → `forgot-password-form.tsx` vs Design | The table gives Back to Login as "`ButtonLink variant="ghost"` or `link`", but Design gives it as a text link with the `link` utility and `ArrowLeft`. A test cannot assert an "or".                                                                                                             | Pick one. The Design section's `link`-utility text link matches the mockup and Sign In's "Forgot Password?" link.                                                           |
| F3 | non-blocking | Design       | Components → `forgot-password.tsx`              | The spec says both views "share" the icon + `h1` + subtitle block, but it also passes `headingRef` into each view. So the block either lives once in `ForgotPassword` or is copied into two components, which web-patterns §9 forbids ("no copied class strings").                                     | Give the header block one home: the parent renders it with per-view texts, or one small header component is used by both views.                                             |
| F4 | non-blocking | Design       | Components → `use-forgot-password.ts`           | The state is `submittedEmail: string \| null`, but `handleChangeEmail` "clears the view flag but keeps the email". One nullable value cannot hold "form view, email kept".                                                                                                                       | Name both pieces of state, e.g. `email: string` + `isSent: boolean`. Neither is persisted (C1).                                                                                    |
| F5 | non-blocking | Coverage     | Acceptance criteria                             | The spec renumbers the story ACs and does not map them: story AC-2 → spec AC-2 + AC-3, AC-3 → AC-5 + AC-6, AC-4 → AC-4, AC-5 → AC-7. That makes the plan's AC → test matrix and the review trace harder to follow.                                                                                   | Add the story AC IDs to each spec AC's reference list, or add a one-line mapping.                                                                                       |
| F6 | non-blocking | Design       | Strings                                         | The spec puts the dictionaries at `messages/en.json` / `messages/uk.json`. They actually live at `src/features/i18n/messages/`. Also, `errors.is_string` does not exist: a text input never produces it, and `errorText` falls back to `unexpected`.                                                       | Cite the real path. No new `errors.*` key is needed.                                                                                                                         |
| F7 | non-blocking | Risk         | Front matter `risk: normal`                     | `normal` is defensible. The BFF route is anonymous, with no session, cookie or token handling. Still, the story adds `/forgot-password` to `AUTH_PATHS`, which the proxy's session redirect uses, and stage-map `high_when` lists "touches authentication". US-01-09-api is `high`. | No change required. The human may raise it at HUMAN_SPEC_APPROVAL.                                                                                                          |

## Checked

- Coverage: OK. Story AC-1…5, C1–C4, every Q5 item and every Spec-checklist line (route, `PUBLIC_PATHS` + `AUTH_PATHS`, Zod + `emailVectors`, BFF + adapter mapping, all states, countdown `aria-label`, `en`/`uk`, 360 px, heading focus) are present. Traceability: F5.
- Testability: OK. Error, `429` with and without `Retry-After`, Resend failure and double-press cases each have their own AC. Ambiguities: F2, F4.
- Faithfulness: OK. "30 minutes" = BR-004; the neutral copy satisfies RESET-AC-01 / BR-005; the 60 s client countdown mirrors D-01-33; the placeholder drop and toast-for-server-panel follow D-01-20 and the design README. The `keepFocus` and `emailField` refactors are backed by web-patterns §10a ("a third use moves the pattern into `Button`") and DRY.
- Boundaries: OK. No business rule in the web, Zod only mirrors, the adapter is in `lib/api` per §7 (`apiFailure` with `expected: [[429, 'rate_limited']]`, `fields: ['email']` matches `lib/api/errors.ts`), the route is `withSameOrigin`, the body is rebuilt, `clientIpFrom`, and client files import nothing through `@/features/auth`. No `bff` schema access.
- Security: OK. The route is anonymous and same-origin, nothing is logged, the email never enters a URL or storage (C1), no session or cookie is touched, and a browser-sent `X-Client-Ip` is never forwarded (D-01-16).
- Contract: OK. `POST /api/v1/auth/password-reset` `{ email, locale }` with `204` / `400 validation_failed` + `fieldErrors.email` / `429 rate_limited` + `Retry-After` / `500 internal_error` matches US-01-09-api "Errors". `RequestPasswordResetDto` and `RequestPasswordResetData` exist in `packages/api-client/src/generated/types.gen.ts`. The mirrored `email` field names `emailVectors` (ADR-004).
- Design (web): OK. Mockup panels Default / Validation error / Loading are used, Error (server) becomes a toast (D-01-20), there is no sidebar on auth pages, Check Your Inbox follows C2, every UI state is listed and every key has `en` + `uk`. Header and link details: F2, F3, F6.
- Conventions: OK. No new project-wide convention. The cited Next.js docs paths exist in `apps/web/node_modules/next/dist/docs/`.
- Size and quality: OK. The story stays small, though `Button` and `register-schema` are touched. F1 is a pseudo-code bug.
- Risk: OK (F7).
