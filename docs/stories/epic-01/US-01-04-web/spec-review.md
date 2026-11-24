---
artifact_type: specification_review
story: US-01-04-web
layer: web
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T20:50:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
---

# US-01-04-web — Spec review

## Verdict

PASS — v3 fixes F7 (query kept on a bare-locale swap, vector added) and F8 (row rewritten,
`prettier --check` clean) as the human asked at HUMAN_SPEC_APPROVAL; F3 is confirmed by the human.
One new non-blocking point: AC-4's "uses `\`" reject is wider than the unchanged
`internalReturnPath`.

## Findings

| #   | Severity     | Area             | Spec location                                     | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                                                                                                    |
| --- | ------------ | ---------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | Design           | Route → Page; Design → Order                      | **Resolved** (v2). Icon tile and `h1` are the static shell above `<Suspense><SessionRecovery/></Suspense>`; order icon → title → reason → action; page test asserts it. Unchanged in v3.                                                                                                                                                                                                                                                                                   | —                                                                                                                                                                                                                                                                      |
| F2  | non-blocking | Design           | Design → Icon tile                                | **Resolved** (v2). Unchanged in v3.                                                                                                                                                                                                                                                                                                                                                                                                                                        | —                                                                                                                                                                                                                                                                      |
| F3  | non-blocking | Faithfulness     | AC-4; Open points                                 | **Resolved.** The human confirmed the redirect-chain definition (auth-page target or own `returnTo`) at HUMAN_SPEC_APPROVAL 2026-11-15T20:32:06Z; recorded in `feedback` and Open points.                                                                                                                                                                                                                                                                                  | —                                                                                                                                                                                                                                                                      |
| F4  | non-blocking | Testability      | AC-4; Tests                                       | **Resolved** (v2). Trailing-slash auth paths still named rejects.                                                                                                                                                                                                                                                                                                                                                                                                          | —                                                                                                                                                                                                                                                                      |
| F5  | non-blocking | Testability      | UI states → Locale switched                       | **Resolved** (v2).                                                                                                                                                                                                                                                                                                                                                                                                                                                         | —                                                                                                                                                                                                                                                                      |
| F6  | non-blocking | Size and quality | AC list                                           | Unchanged: 6 ACs against `story_rules.small` 5; AC-6 traces to C4 / D-01-26, acceptable.                                                                                                                                                                                                                                                                                                                                                                                   | None required.                                                                                                                                                                                                                                                         |
| F7  | non-blocking | Testability      | AC-3; `recovery-destination.ts`; Tests            | **Resolved.** `recoveryDestination` splits the `internalReturnPath` result at the first `?`, swaps the locale on the pathname only and appends the search (as `use-locale-toggle.ts`). AC-3 names `/uk?x=1` → `/en?x=1` and the unit row lists it. Checked against code: `swapLocale('/uk', 'en')` = `/en`; `internalReturnPath` returns `pathname + search` (no hash), so the split is exact.                                                                             | —                                                                                                                                                                                                                                                                      |
| F8  | non-blocking | Size and quality | Components → `hooks/use-sign-in-form.ts`; file    | **Resolved.** The row is prose plus plain code spans (no escaped backticks); `npx prettier --check docs/stories/epic-01/US-01-04-web/spec.md` → "All matched files use Prettier code style!".                                                                                                                                                                                                                                                                              | —                                                                                                                                                                                                                                                                      |
| F9  | non-blocking | Testability      | AC-4 ("uses `\`"); Tests → `recovery-destination` | Not raised in earlier passes. AC-4 lists "uses `\`" as its own reject, but `internalReturnPath`, which the spec keeps unchanged, accepts e.g. `/en\goals`: `new URL` folds it to `/en/goals`, an internal path. Only `/\host` and `\` dot-segment escapes (`/en/..\..\/evil.com`) are rejected (existing `internal-return-path.spec.ts`). A test writer taking AC-4 literally would write a vector the planned code fails. The fold is safe (same origin, locale checked). | Narrow the wording to the cases the helper rejects (`/\host`, `\` escaping the locale via dot segments), or state that a `\` folded into an internal path is accepted; keep "`internalReturnPath` unchanged". Can be settled at PLANNING / TEST_FIRST without a human. |

## Checked

- Coverage: OK. Story AC-1…AC-5, C1–C4, Q5–Q7, A1, A2 and every Spec-checklist item traced; the human's gate comment (F7, F8, F3, uk) is fully reflected.
- Testability: OK, see F9. F7 resolved; each AC maps to a Tests row; error and edge cases have their own AC.
- Faithfulness: OK. F3 confirmed; consistent with FR-003, SES-04, LOGIN-02, UF-03, SES-AC-09/10/11, UI-03, D-01-24/25/26.
- Boundaries: OK. Code in `features/auth`, `swapLocale` exported from `features/i18n/index.ts` (no copy); §4 `.catch` schema, §7 errors, §8 roles; `returnTo` never reaches the BFF; Login unchanged.
- Security: OK. `returnTo` re-validated with `internalReturnPath` + redirect-chain reject before `router.replace`; the bare-locale fix only appends an already validated search. Sign-in reuses the BFF route (SES-01, ADR-010).
- Contract: OK. No new BFF or NestJS call; `session_expired` / `session_invalid` exist in US-01-04-api spec v1; no new mirrored rule, no vector set needed (ADR-004).
- Design (web): OK. Panels and corrections listed; `AuthLayout` toggle EN / УКР; all UI states; `en` + `uk` for every new key, uk confirmed at the gate.
- Conventions: OK. No new project-wide convention; promotions to web-patterns §2/§7/§11 listed for HUMAN_ACCEPTANCE.
- Size and quality: OK, see F6. Prettier clean (F8).
- Risk: OK. `risk: high` matches `story_rules.risk` (sessions, auth).
