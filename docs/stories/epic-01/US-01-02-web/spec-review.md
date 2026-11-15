---
artifact_type: specification_review
story: US-01-02-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T09:00:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 16 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 02fa901579cf }
---

# US-01-02-web — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C4, D-01-23) and Spec-checklist item is in the
spec as a testable AC. Nothing breaks the BFF or file-role boundaries. The three open points are
not defects: one is for the owner at acceptance, two are for the plan.

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                                                                                                                         |
| --- | ------------ | ------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Design       | Strings `pageTitle`; Open points | `pageTitle` "Welcome" / «Ласкаво просимо» matches the approved C3 text. The existing pages use "Sign In · Archipelago" and "Dashboard · Archipelago" (`messages/en.json`, `uk.json`), but no written pattern requires the suffix, so the spec is right to follow C3. **Open point 1 → owner.**                                                                                                                                         | None needed in the spec. The owner confirms or aligns it at HUMAN_ACCEPTANCE (one key per language). If the suffix becomes the rule, promote it to web-patterns §10.                                                                                         |
| F2  | non-blocking | Conventions  | Components; Open points          | `button-variants.ts` + `ButtonLink` is justified. `button.tsx` is `'use client'` (it calls `useI18n`), so a Server Component cannot call its `buttonVariants`. web-patterns §9 says an interactive element's style has one home in `components/ui`, and C4 makes Skip a link. This is a small primitive, not a new layer and not an ADR matter. **Open point 2 → plan, not blocking.**                                                | Plan: `button.spec.tsx` passes unchanged and a `button-link.spec.tsx` covers `href`, variant and `focus-ring`. At acceptance, consider adding "links styled as buttons use `ButtonLink`" to web-patterns §9.                                                  |
| F3  | non-blocking | Testability  | Route → Rendering / Plan note    | The spec leaves `instant = false` on `(onboarding)/layout.tsx` to "the build decides". With `cacheComponents: true`, the page reads the session cookie through `requireAccount` with no `<Suspense>` above it. The only working precedent, `dashboard/page.tsx`, sits under `(protected)/layout.tsx`, which sets `instant = false` (`02-route-segment-config/instant.md`, "Disabling static shell validation"; web-patterns §6). So the flag is probably needed. The spec states the fallback and its scope, so this is not a defect. **Open point 3 → plan, not owner.** | Plan: decide it up front (most likely add `instant = false` to the group layout, with the same reason as web-patterns §6) and confirm with `pnpm --filter @archipelago/web build`. If it is added, record it in web-patterns §6 at acceptance.                |
| F4  | non-blocking | Coverage     | AC list / Out of scope           | The story's `epic_refs` include ONB-AC-18 ("Skip Setup is available at every onboarding step"). The spec cites it nowhere. Its substance is EPIC-06 guided steps (D-01-01); Welcome's Skip is covered by AC-2.                                                                                                                                                                                                                         | Cite ONB-AC-18 under Out of scope (EPIC-06 steps) or as "partly" on AC-2, so traceability is complete.                                                                                                                                                      |
| F5  | non-blocking | Testability  | Tests table AC-3                 | "page imports no verification source" is a static check. The observable check is the render assertion (no banner or status text), and the spec lists that too.                                                                                                                                                                                                                                                                      | Plan: make the render assertion the primary AC-3 test.                                                                                                                                                                                                      |

## Checked

- Coverage: OK. Story AC-1…AC-4 map to spec AC-1…AC-4. C1 maps to AC-4, C2 to AC-1/Design, C3 to Strings, C4 to AC-2/AC-3/AC-5. All Spec-checklist items are covered. F4 is a traceability gap only.
- Testability: OK. Each AC has a named check, and the error and edge cases (no cookie, `session_invalid`, other read failure, direct visit) have their own AC-5/AC-4 clauses. See F3 and F5.
- Faithfulness: OK. Nothing is added beyond the story, C1–C4, D-01-01, D-01-13 and D-01-23. Create First Project, the illustration and the emoji are excluded, as approved.
- Boundaries: OK. No BFF route, api-client call or session change. The only server read is the existing `requireAccount`. Page and layout are composition only (§8). `WelcomeFeature` is UI-only in `features/auth` and exported through `index.ts`. `components/ui` imports no feature. Only the `bff` schema is touched (indirectly, through the existing session read).
- Security: OK. A protected path stays out of `PUBLIC_PATHS` and `AUTH_PATHS`, so the proxy sends a request without a cookie to login. `session_invalid` goes through `/api/session/clear`. No tokens reach the client, there is no form (so no CSRF surface) and nothing is logged.
- Contract: OK. No `depends_on`, no api call and no mirrored field, so no vector set is needed.
- Design: OK. Spec follows `onboarding-journey.png` panel 1 with C2/C3 corrections. `workspace-welcome-screen.png` is superseded (design README, UI-AC-06, C11) and `sign-in-welcome.png` is dropped. `AuthLayout` has no sidebar. All UI states are covered, and `en` + `uk` exist for every key. See F1.
- Conventions: OK. No project-wide convention is invented. See F2 and F3 for later promotion.
- Size and quality: OK. The story is small: one route group, one page, one component, one UI primitive. The spec has 6 ACs against the story's 4; AC-5/AC-6 come from the clarification checklist, not from new scope.
- Risk: OK. `normal`. Existing session plumbing is reused unchanged, with no cookie, session, migration or authorization change (`story_rules.risk.high_when`).
