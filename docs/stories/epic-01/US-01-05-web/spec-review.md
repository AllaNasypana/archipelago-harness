---
artifact_type: specification_review
story: US-01-05-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-18T11:51:06Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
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
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2f4ec3030619 }
---

# US-01-05-web — Spec review

## Verdict

PASS — spec v2 resolves the blocking v1 finding (Log out hover contrast) and F2–F5. The spec is
complete, faithful to C1–C7 and the cited rules, and stays within web boundaries. One
non-blocking accessibility detail remains.

## Findings

| #   | Severity     | Area         | Spec location                                             | Finding                                                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                                                                                   |
| --- | ------------ | ------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Design (a11y) | UI states "failed" ("focus stays on the button"); Accessibility → Pending | The pending row uses the native `disabled` attribute. When a focused button becomes `disabled`, current browsers can drop focus to `<body>`. After a failure, focus would then not be "on the re-enabled button" as the spec claims, and the next Escape would not reach the panel's `onKeyDown`. jsdom does not show this behavior, so the planned unit tests would not catch it. | Planning should either keep focus explicitly (for example `aria-disabled="true"` plus the existing `useRef` guard instead of `disabled`, or move focus back to the button on failure) or drop the "focus stays" claim. Whichever it picks, state it in the plan and test it. |

## Checked

- v1 findings: F1 resolved. Hover is `hover:underline` with no background, so the text only sits on `bg-card` (`#dc2626`/`#ffffff`, 4.83:1). That pair is already asserted in `theme.spec.ts` (`['destructive', 'card', 4.5]`), and the AC-1 test asserts that there is no `hover:bg-*` class. The panel is `bg-card` in `profile-menu.tsx`, and the theme is light-only. F2 is resolved: AC-3 now states "no NestJS refresh call" and `ended`. F3 is resolved and listed under Known, accepted limits. F4 is recorded as a deliberate §7 deviation and promote candidate. F5 is resolved: the border is dropped to match the mockup.
- Coverage: OK. Story AC-1…AC-4 map to spec AC-1…AC-7. C1–C7, Q6/Q7 and the promote candidates are present.
- Testability: OK. Each AC has its own test row. The error and edge cases (NestJS `400`/`5xx`/timeout/network, DB throw, missing or malformed cookie, `403`, no response, invalid flag) each have an AC.
- Faithfulness: OK. SES-03, SES-AC-05/06/07, UF-04, UI-02/UI-04, FR-004/FR-045, D-01-07/20/25/26 are cited. The `403` → toast rule follows C4's "(`204` or `5xx`)". Nothing is added beyond those.
- Boundaries: OK. The `app/api` route uses `withSameOrigin`. `ProfileMenu` takes a slot and imports no feature. Client files avoid the `@/features/auth` barrel. Only `bff.session` is touched. NestJS is called after commit. The helpers it reuses exist (`lockSessionRow`, `withLockedSession` options `5_000`/`15_000`, `clearSessionCookie`, `currentHash`, `bffErrorResponse`, `unexpectedFailure`, `parseApiBaseUrl`, `API_TIMEOUT_MS`, `showErrorToast`).
- Security: OK. It has a CSRF `Origin` guard. Responses carry no token. The cookie is cleared in `finally` on every handler path. Nothing is logged (ADR-007). Server refusal covers a lost broadcast.
- Contract: OK. `POST /api/v1/auth/sign-out` `{ refreshToken }` → `204`/`400`/`500` matches US-01-05-api. No mirrored field, so no vector set is needed (ADR-004).
- Design (web): OK, except F1. The profile panel matches the mockup with the D-01-07 correction. The notice is `text-foreground` on `success-soft` and the new pair is added to `theme.spec.ts`. The app shell comes from `general/`. All UI states are listed. `en` + `uk` are given for both keys.
- Conventions: OK. No project-wide convention is invented. Pattern deviations (§7, §11) are recorded as promote candidates.
- Size and quality: OK. It is a single layer and one action with its route, adapter and listener.
- Risk: OK. `high` in the story, the invocation and the spec.
