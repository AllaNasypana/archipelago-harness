---
artifact_type: specification_review
story: US-06-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T18:53:01Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/context.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-14-web — Specification review

## Verdict

PASS — spec v2 fixes the three blocking findings of v1 (F1, F2, F4) and the fixes break nothing
next to them; F3 and F5 stay non-blocking for PLANNING and the owner.

## Previous findings

| # | Status | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Tests → "AC-6 language toggle and browser Back with a changed form" names cases that exist: `create-goal-form/index.spec.tsx` l.1135 (row "the language toggle", l.1133) and l.1193; `edit-project-gate/edit-project-form.spec.tsx` l.599 (row l.597) and l.699. New unit row in the existing `features/i18n/hooks/use-locale-toggle.spec.tsx` asserts the query is kept. "AC-4 Enter, Ctrl/Cmd+Enter, submit lock" cites "EditProjectForm keyboard (US-00-14-web AC-1, AC-3, AC-4, AC-6)" (l.344) |
| F2 | resolved | AC-3 and `use-first-goal-step.ts` use `goal.projectId`; Tests row "AC-3 step 2 ids differ" (p-1 opened, p-2 created, p-1 in neither URL) |
| F3 | non-blocking, open | Open points → D-06-35 mechanism hands it to PLANNING, with the re-read requirement and the §13 exception path |
| F4 | resolved | AC-4 last sentence states the observable (current values and `version` after the step's own save); the deferred row checks a second save with no conflict Banner; the accepting Open point is gone |
| F5 | non-blocking, kept | Feedback addressed: the heading stays in the gate because it depends on the mode — a valid choice |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Faithfulness | Open points (D-06-35 mechanism) | The visible outcome of AC-3 and the AC-4 traversal sentence rests on a mechanism PLANNING has to choose. Until then, only the deferred browser row proves it. Each AC still has automated rows for its other parts, so this is not an AC with no automated test | PLANNING: choose a mechanism that re-reads on traversal and add an automated check where one can observe it (for example the hook asserting the entry carries no Next.js state). Name any `window.history` use as a §13 exception |
| F5 | non-blocking | Design | Route → step 1 | The create-mode heading now streams after the fallback | Owner's call. Optional: keep it static and let the gate choose only the review texts |

## Checked

- Coverage: OK. Story AC-1…5 map to spec AC-1…7. Every clarification decision is in the spec (D-06-35 → AC-3; C1 → AC-5; D-06-36 → AC-7; C2 → AC-7 and the hook; C3 → Strings) and so is every Spec-checklist item.
- Testability: OK (F2 resolved).
- Tests: OK (F1 resolved). The cited existing tests exist with the quoted names: create-goal-form, use-create-goal-form, use-edit-project-form, edit-project-form (keyboard, leave guard, browser Back), use-locale-toggle, messages.spec, first-project-step.
- Context: OK. Checked against the sources: FR-007 (BRD l.363–372), D-06-35 and D-06-36 (`decisions.md` l.480–500), README → Onboarding wizard (l.650–659), PRJ-AC-019/020. The quotes are verbatim, and nothing binding beside them is missing. FR-007 "skipped entirely" belongs to EPIC-07 and is listed as out of scope.
- Faithfulness: OK (F4 resolved); F3 open. Mockup copy (`ui-15` and `ui-16` render: headings, subtitles, Save and Continue, Saving…) matches the Strings table, en and uk. FR-050 (BRD l.669–675) checked for F1: the language toggle and browser Back are listed.
- Boundaries: OK. Business rules stay in NestJS. The files follow §8 roles: each move gives a component imported from two folders its own folder. `goals/client.ts` follows the client.ts rule. `requireWizardProject` is server-only over `lib/api`. Reads sit in gates inside `<Suspense>` (§6). Errors use §7 as is. `generateMetadata` reading `searchParams` on step 1 is allowed (`generate-metadata.md` → With Cache Components): the gates defer too, so the page is not fully prerenderable.
- Security: OK. No new route handler, cookie or session effect. The existing routes are `withSameOrigin`. Ids are URL-encoded in hrefs. Welcome stores nothing.
- Contract: OK. `POST /api/goals` and `PATCH /api/projects/[id]` exist with the codes used (`stale`, `archived` outcomes in `use-edit-project-form.ts`). No mirrored rule, so no vectors.
- Design (web): All UI-16 create states and the UI-15 Edit · after Back / Edit · saving / Back · unsaved states are covered. No sidebar. Every key has en and uk. F5.
- Conventions: OK. No new project-wide convention. A `window.history` exception would go through §13 promotion at acceptance (F3).
- Size and quality: OK. One step plus the reopened step, which reuse existing forms through optional props.
- Risk: OK. `normal` matches the story: no session, cookie, BFF or api change.
