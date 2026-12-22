---
artifact_type: specification_review
story: US-06-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T17:19:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-13-web — Spec review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) without breaking the rows around them;
the remaining findings are judgements for PLANNING or the owner.

## Previous findings

| # | v1 severity | Status | Evidence in spec v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | Tests → AC-4 / AC-5 untouched rows now observe the link `href` (en + uk), no dialog, no `router.push`, no fetch; `router.push` only on the armed Discard rows, matching `use-guarded-navigate.ts` |
| F2 | blocking | resolved | Tests → "AC-6 signed out": `proxy.spec.ts` cases for `/en\|uk/onboarding/project`, without cookie `307` to `/<locale>/login`, with `__Host-session` pass-through (`x-middleware-next`); same shape as the existing `/welcome` block (`src/proxy.spec.ts` l.110–130) |
| F3 | non-blocking | resolved | BFF and data: design note that `SessionGate` → `requireAccount` never reads `emailVerified` (ONB-AC-05) |
| F4 | non-blocking | open (PLANNING) | hook signature `useCreateProjectForm(onCreated?, isNameFocusedOnOpen = false)` kept; an options object is PLANNING's choice |
| F5 | non-blocking | open (owner) | done state and `step` 2/3 indicator cases ship with the frame per the story Notes |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F6 | non-blocking | Tests | Tests → AC-5 Back, untouched | "no `replace`" on an unarmed `Link` is not visible in the DOM; the `href` and no dialog are what the row can observe. The history entry rests on `Link`'s default push (C2). | PLANNING may drop the "no `replace`" clause for the untouched case or assert it on the rendered props; no spec change needed. |

## Checked

- Coverage: OK — story AC-1…AC-5 map to spec AC-1…AC-6; D-06-05 (c), C1 (no step-2 placeholder), C2 (Back is a normal navigation) and every Spec-checklist item present.
- Testability: OK — each AC observable; error, leave and session states have their own rows.
- Tests: OK — F1, F2 resolved; F6 non-blocking. New rows checked against code: `GuardedLink` unarmed = plain `Link`, `proxy.ts` redirects with `307`, session cookie `__Host-session`.
- Context: OK — unchanged since v1 (D-06-05, D-01-01, D-01-09, FR-050, README → Onboarding wizard verified then); v2 adds no rule ID.
- Faithfulness: OK — v2 changed only Tests and one design note; nothing added beyond story, rules or decisions.
- Boundaries: OK — no BFF, session, cookie or proxy change; §8 roles as in v1.
- Security: OK — proxy coverage of `/onboarding/*` now tested (F2).
- Contract: OK — only `POST /api/projects` via `postCreateProject`; no mirrored rule added.
- Design (web): OK — UI-05, UI-15, `onboarding.js` frame; en + uk for every key.
- Conventions: OK — none invented.
- Size and quality: OK — one step plus the frame (story size exception; F5).
- Risk: OK — `normal`.
