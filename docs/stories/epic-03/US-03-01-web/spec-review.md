---
artifact_type: specification_review
story: US-03-01-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T13:51:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
verdict: PASS
---

# US-03-01-web — Specification review

## Verdict

PASS. Spec v3 changes only the form-card surface: the page now uses one `.form-card` class instead of copying the utility set. The change follows pattern 09, and no blocking issue was found.

## Previous findings (v2)

v2 had no blocking findings. F6 (non-blocking) is still open, see below.

## Findings

| #   | Severity     | Area        | Spec location                     | Finding | Fix |
| --- | ------------ | ----------- | --------------------------------- | ------- | --- |
| F6  | non-blocking | Coverage    | AC-4                              | Still open. AC-4 does not name FR-050 bullet 2: closing or reloading the tab shows the browser's own confirmation. The reused guard handles `beforeunload` (`use-leave-guard-state.ts`). | Let the plan's AC → test matrix map FR-050 bullet 2 to the reused guard, or name it in AC-4. |
| F7  | non-blocking | Conventions | Design → "Projects files untouched" | `.form-card` gives the set `w-full max-w-3xl p-6 sm:p-8` one home. At base `35dc2a9`, the same set is still copied in `projects/create/page.tsx` (line 24) and `edit-project-fallback.tsx` (line 17). Pattern 09 says one home, never copied. That copy predates this story, so leaving it as is follows stage-contract "While working". The story already edits `features/projects` (R2), though. | Optional: the plan may repoint those two classNames (and the `CARD` constant in `projects/create/page.spec.tsx`) to `card form-card`, with behavior unchanged. Otherwise, leave them as they are. |

## Checked

- **Coverage:** OK. Story AC-1…5, D-03-19, C1, C2 and every Spec-checklist item map to AC-1…7, Form, UI states and the manual row. See F6.
- **Testability:** OK. Each AC can be observed on its own. These cases each have their own clause: `409` taken, other failures, session end, BFF `400`, empty or partly typed Deadline, and one `h1` per load state.
- **Context:** OK. Every Sources quote is either met or named Out of scope. I re-opened three sources, and they match the packet: BR-008 (BRD l.190), GOAL-AC-05 and GOAL-AC-42 (epic l.210, l.259), and D-03-19 (`decisions.md`). Nothing next to them binds the story beyond the packet.
- **Faithfulness:** OK. v3 adds no requirement. `.form-card` is a styling home only.
- **Boundaries:** OK. `.form-card` belongs in `styles/components.css` because it is non-interactive markup (pattern 09 table). The gate and fallback use `card form-card`, and the form renders no surface (pattern 08, US-02-01-web). The gate read follows ADR-019 and pattern 06, and `server.ts` serves the route.
- **Security:** OK. The route uses `withSameOrigin`, the body is rebuilt from five keys, and the token comes from `getLiveAccessToken`. Nothing is logged and no cookie changes.
- **Contract:** OK. `CreateGoalData`, `CreateGoalRequestDto`, every code, and `fieldErrors.name` on `409` all exist in the api spec v3. Each mirrored field names its vector set.
- **Design (web):** OK. The spec covers the six mockup-06 states, §6.1 corrections 1 and 2, the actions row, Create and Edit, 320 px, and `en` + `uk` for every new key. Two claims about `.form-card` are correct:
  - Tailwind is 4.3.5 (`node_modules/tailwindcss/package.json`), and its `@apply` rejects a non-utility class ("Cannot apply unknown utility class", `dist/lib.js`).
  - `.form-card` comes after `.card` in the same layer, so its `p-6` beats `.card`'s `p-5`.
- **Conventions:** OK. The spec follows ADR-006, 015, 016 §6, 018, 019 and 020. See F7.
- **Size and quality:** OK. This is still one story, and the spec copies no rule text.
- **Risk:** OK. `normal` matches the story.
