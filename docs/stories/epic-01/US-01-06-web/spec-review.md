---
artifact_type: specification_review
story: US-01-06-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-22T14:28:02Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 25 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
---

# US-01-06-web — Spec review

## Verdict

PASS. The spec covers every story AC, clarification decision (C1–C8, A1–A3) and Spec-checklist
item. It stays inside the BFF boundary and the US-01-06-api contract. None of the findings blocks
the story. Planning should settle F1–F3 and F6.

## Findings

| #   | Severity     | Area               | Spec location                                                     | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                                                                                                                                                          |
| --- | ------------ | ------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Security           | Route "Header"; BFF route (`withSameOrigin`)                      | The document sends `Referrer-Policy: no-referrer`, and `withSameOrigin` rejects a `null` `Origin` with `403`. Under the Fetch spec, a same-origin `fetch()` (mode `cors`) still sends its real `Origin`. A POST in another mode (a form, a `navigate` request) would send `Origin: null` under `no-referrer`, so every verify would end in the server-error state. Unit tests mock `fetch` and cannot catch this.                                                                                       | The spec should say that the client call must be a `fetch()` POST, never a form submit. The plan should add one real-browser check (manual at REVIEW, or e2e when available): with the header present, the POST reaches the route handler and is not answered `403 origin_not_allowed`. |
| F2  | non-blocking | Design (a11y)      | UI states (verifying, server_error); Accessibility "Verifying"    | `Button isLoading` sets native `disabled`. The focused Verify Email / Try Again button therefore drops focus to `body` for up to 5 s, and its sr-only "Loading…" is not announced. web-patterns §10a has a pattern for a non-form action button that must keep focus while pending: `aria-disabled` + `aria-busy` with the `useRef` lock. Focus does reach the heading after the answer (AC-4), so this is a quality gap, not a broken AC.                                                              | Planning chooses one and records why: native `disabled` (accepting the focus loss), or the §10a `aria-disabled` pattern, keeping the "Verifying…" label from the mockup.                                                                                                                   |
| F3  | non-blocking | Security           | AC-7 bullets 3–4; Open points 2                                   | 1. Before a result, `useLocaleToggle` calls `router.push(… + window.location.search)`, which adds a **second** history entry that still holds the token. `replaceState` after the result cleans only the current entry, so Back reveals the token URL again. C3/Q3 asked to keep the token out of history.<br>2. A repeated `token` parameter (AC-2) is never posted, so it is never cleaned from the URL.<br>Neither weakens the referrer protection.                                                     | Record both cases in Open points 2 as accepted, or have the plan avoid them (e.g. no locale switch while a token is in the URL, or a replace navigation on this page). Do not widen the scope without the owner.                                                                               |
| F4  | non-blocking | Size and quality   | Acceptance criteria                                               | The story's 5 ACs become 7 spec ACs (`story_rules.small`: at most 5). Only AC-2 names its story AC. The scope has not grown: the split serves testability.                                                                                                                                                                                                                                                                                                                                                | Add a short trace line per spec AC (story AC-1 → AC-1, AC-2; AC-2 → AC-3; AC-3 → AC-4; AC-4 → AC-5, AC-6; AC-5 → AC-7), so later stages and the epic review can map them.                                                                                                                    |
| F5  | non-blocking | Boundaries         | BFF and data, `lib/api/get-account.ts` change                     | The 200 shape check now also requires a boolean `emailVerified`. This changes `requireAccount` for every protected page: a 200 without that field now gives `null` (neutral profile) instead of the name. The generated `AccountResponseDto` marks `emailVerified` as required, so this is safe today. The spec lists the regression tests.                                                                                                                                                               | None needed in the spec. The plan names this cross-page effect in its impact section.                                                                                                                                                                                                       |
| F6  | non-blocking | Design             | Design ("Not color alone", `.status-icon`), UI states icon pairs  | The spec calls the icons decorative, so it adds no contrast obligation. That matches WCAG 1.4.11. However, web-patterns §9 says `src/styles/theme.spec.ts` asserts "every used pair". New pairs such as `text-warning` on `bg-warning-soft` and `text-success` on `bg-success-soft` may fall below 3:1.                                                                                                                                                                                                   | The plan decides, against `theme.spec.ts`, whether to add these pairs to it or to record them as decorative exemptions there.                                                                                                                                                                 |

## Checked

- **Coverage:** OK. Every story AC is covered: AC-1 → spec AC-1/AC-2, AC-2 → AC-3/AC-6, AC-3 → AC-4, AC-4 → AC-5/AC-6, AC-5 → AC-7. Every decision C1–C8 is covered, plus A1–A3, the D-01-30 note (Q9) and every Spec-checklist line: route, `PUBLIC_PATHS`, metadata, header and its test, states, focus, query schema, BFF route, adapter, viewer read, double-submit guard, URL clean-up, en/uk strings and tests per AC.
- **Testability:** OK. Each AC is observable, and the error and edge cases have their own ACs (AC-2, AC-6). The test-level table maps every AC (F4 is traceability only).
- **Faithfulness:** OK. The spec follows EV-03, EV-06, EV-07, EV-AC-04/10/11/12, UI-10, UI-11, epic §7.8 and D-01-29/30. Nothing is added beyond the story, the decisions and the web-patterns mandates (the `.status-icon` move follows §9's second-use rule).
- **Boundaries:** OK (F5). Business rules stay in NestJS, Zod only parses the URL, file roles follow §8, the BFF errors use the §7 format with one mapping place in the adapter, and no token reaches the client. `requireAccount` is explicitly avoided (`x-return-to` holds the token). No `bff` schema change.
- **Security:** OK (F1, F3). `withSameOrigin` is in place, the route makes no session or cookie change, the token is not logged and its absence from logs is tested, there is no `X-Client-Ip` (api C1), there are no third-party assets, and there is no Session Expired redirect (C8).
- **Contract:** OK. `POST /api/v1/auth/verify-email` with `{ token }` → `204`, `422 verification_link_expired|invalid` and `400 validation_failed` match the US-01-06-api spec. `VerifyEmailData`, `VerifyEmailRequestDto` and `AccountResponseDto.emailVerified` exist in `packages/api-client`. There are no shared vectors (api spec "Shared vectors": none, ADR-004).
- **Design (web):** OK (F2, F6). Panels 1–2 are used, content area only, in `AuthLayout`. The corrections are listed: C5, Send New Link replaced (C1), the server-error state, the D-01-19/21 fill and reworded copy. Every UI state is defined, including the fallback. Every key has `en` and `uk`, with «Акаунт» per D-01-18. The named lucide icons exist in the installed `lucide-react` 1.72.0, and the tokens exist in `theme.css`.
- **Conventions:** OK. No project-wide convention is invented. The Next.js choices cite installed docs: `headers.md`, `cacheComponents.md`, `04-linking-and-navigating.md` ("Native History API") and `logging.md`. I checked them under `apps/web/node_modules/next/dist/docs/01-app/`.
- **Size and quality:** F4. One feature folder plus one adapter, one BFF route and a config entry; no speculative layers.
- **Risk:** OK. `risk: high` matches `story_rules.risk.high_when` (BFF token boundary, cookies, session read).
