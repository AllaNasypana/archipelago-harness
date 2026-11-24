---
artifact_type: specification_review
story: US-00-04-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T20:45:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 12 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Spec review

## Verdict

PASS — v1's blocking F1 is resolved: AC-6 restores "no app content is shown", and the page now
awaits the account verdict through `requireAccount` before it renders; F2–F7 are handled.

## Findings

Previous review (v1):

| #  | v1 severity  | Status   | Where handled in spec v2 |
| -- | ------------ | -------- | ------------------------ |
| F1 | blocking     | resolved | AC-6 uses the story's wording and covers shell and page, hard load and client navigation. Route → "No app content before the verdict": the page awaits `requireAccount(locale)`, and nothing wraps `children` in `<Suspense>` or `loading.tsx` in `(protected)` or `[locale]/layout.tsx`. Repo check: `[locale]/layout.tsx` has no `<Suspense>`, and there is no `loading.tsx` in `app/`. "One account read per request" uses React `cache` (not `use cache`). A page-level test is added in Tests: "redirect propagates and no `h1` is rendered". |
| F2 | non-blocking | handled  | It is kept in Open points → Promote (web-patterns §11 rewording), and the BFF and data section cites ADR-010. |
| F3 | non-blocking | handled  | The three **new** keys are still flagged for HUMAN_SPEC_APPROVAL. |
| F4 | non-blocking | resolved | Components → Placement: a new `features/app-shell` owns the cookie read and `setSidebarCookie`. The action reaches `useSidebarCollapse` as the `onCollapsedChange` prop, so no `src/hooks` file and no `components/layout` file imports a feature. The `src/hooks` placement is listed for promotion. |
| F5 | non-blocking | handled  | Manual check (2) now covers the hard load and the client navigation, records 307 vs client redirect, and REVIEW must run it. The page redirect is unit-tested. |
| F6 | non-blocking | resolved | AC-4, UI states and Design → Header: the panel repeats the `aria-hidden` initials avatar only when the name is known. |
| F7 | non-blocking | resolved | Reworded to "a request cookie read with no network or database I/O". |

New in this review:

| #  | Severity     | Area                  | Spec location                                   | Finding | Fix |
| -- | ------------ | --------------------- | ----------------------------------------------- | ------- | --- |
| F8 | non-blocking | Process               | Whole spec                                      | The spec was re-entered from SPEC_REVIEW v1 but has no **Feedback addressed** section (stage-contract "Before working" 3). The fixes are traceable only through inline "(review F4)" and "(review F5)" notes. The table above does that mapping for this round. | Add the section in the next revision, or at the latest before HUMAN_SPEC_APPROVAL, so the human can see the F1–F7 mapping in the spec itself. |
| F9 | non-blocking | Testability / Design  | Route → "No app content before the verdict", client-navigation bullet; AC-6 | On a client navigation, the claim that "the router keeps the current screen until the new payload arrives, and that payload is the redirect" has no cited Next.js doc. The `redirect()` thrown by the page is caught by the framework's per-segment redirect handling. That could commit the newly entered `(protected)` layout with an empty slot for one frame before it navigates to `clear`. On a hard load, `redirect.md` supports the claim: with nothing streamed yet, the result is a 307. | No spec change is needed, because AC-6 states the required outcome. REVIEW must run the client-navigation half of manual check (2). If the shell paints, that is an AC-6 failure to fix in the implementation (for example by keeping the verdict above the shell), not a reason to narrow the AC. |
| F10 | non-blocking | Size and quality      | Open points → Timeout                           | The page now blocks on the NestJS read, so a hung call stalls the whole page and not only the profile button. The spec raises this correctly and does not invent a timeout. | The human decides at HUMAN_SPEC_APPROVAL whether a project-wide `lib/api` timeout convention is needed now or later. |

## Checked

- **Coverage:** OK (F1 resolved). Story AC-1…AC-5 map to spec AC-1…AC-7. Clarification C1–C6, Q7–Q10, D-01-18 and every Spec-checklist item are present. `requireSession` is replaced by `requireAccount`, which covers the same no-row case and gives the same redirect. That is justified in Route → Protection and listed for promotion.
- **Testability:** OK. Each AC is observable, and the error paths (AC-6, AC-7) have their own ACs and tests. See F9 for the one claim that only a manual check proves.
- **Faithfulness:** OK. AC-6 now matches story AC-5. Nothing is added beyond FR-045, D17, D-01-07, D-01-18 and C1–C6. AC-4's panel avatar follows the mockup.
- **Boundaries:** OK. Business rules stay in NestJS. The one mapper is `apiFailure` with `[[401, 'session_invalid']]`, and branching is by `code` (§7). Only `fullName` reaches the client, only the `bff` schema is used, and the layout does no auth check. `components/layout` imports only `@/features/i18n` (§8). F4 is resolved.
- **Security:** OK. The token stays server-side, and no account data goes into `use cache`. `clear` ends a valid BFF row only when NestJS refuses its credential (ADR-010 "BFF"), with no query flag. The sidebar cookie is written only through a Server Function. Nothing is logged (ADR-007, AGENTS.md §7).
- **Contract:** OK. `GET /api/v1/account`, `200 { fullName, email, emailVerified }` and `401 session_invalid` match US-01-13-api v1. There is no form, so no vector set applies.
- **Design (web):** OK. The D17 order, A4 and the D-01-07 corrections are applied, and all UI states are listed, including the panel with and without a name. Every key has `en` and `uk`, and the F3 keys are flagged for the human.
- **Conventions:** OK. Next.js choices cite `node_modules/next/dist/docs` (`instant.md`, `cookies.md`, `redirect.md`, `building.md`, `fetching-data.md`, `authentication.md`). The new web-patterns rules (§6, §7, §8, §11) are listed for promotion, not imposed silently. No project-wide value such as a timeout is invented (F10).
- **Size and quality:** OK. The story is large but cohesive. It adds one new feature folder with a clear owner, and no speculative layers.
- **Risk:** OK. `high` is correct, because the story touches sessions, cookies and the BFF token boundary.
