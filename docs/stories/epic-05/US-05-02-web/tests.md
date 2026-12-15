---
artifact_type: test_report
story: US-05-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T17:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-02-web — Tests

Paths are under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`. Only `fetch`
and `next/navigation` are faked; the dialog spec renders the real owner, triggers, form, leave guard.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1 | `features/goals/utils/goal-view-state.spec.ts` | `canUpdateGoalProgress`: Active (0, 50, 100) true; Completed, archived, Project archived, both false | update |
| AC-1 | `gate/update-progress-trigger.spec.tsx` | section: outline, `w-full xs:w-auto`, hidden icon, `en`/`uk`; empty history: primary + `data-empty-history` | unit |
| AC-1 | `gate/goal-progress.spec.tsx` | `action` in the `.section-heading-row` beside the h2; absent: no button | update |
| AC-1 | `gate/goal-progress-history.spec.tsx` | `emptyAction` only in the empty state; none while loading, on error, beside rows | update |
| AC-1 | `gate/goal-details.spec.tsx` | Active: one outline button; at 100 Mark as Completed the one primary; five ineligible cases none (paired with an Active control); empty-history primary one, `en`/`uk`; only without Events; back after Reopen | update |
| AC-1 | same file, three named cases | "only the Archive button…", "Mark as Completed, then Edit, then Archive … at 100", "Edit inside the actions…": button lists now include Update Progress | update |
| AC-2 | `features/goals/utils/parse-progress-text.spec.ts` | `progressVectors.progress` accept → value, reject → `null` (ADR-004); `''`, `1.5`, `-1`, `1e2`, ` 5`, `0x10`, `101`, `５` → `null`; `040` → 40 | unit |
| AC-2 | `gate/update-progress-dialog.spec.tsx` | opens, URL unchanged, `aria-modal`; Goal + Project + current %; slider 0–100 step 1 and field at 40; Note + `0 / 500`; first focus the slider; typed value moves slider, invalid keeps last valid; slider replaces text; Tab and Shift+Tab wrap; page `aria-hidden`, focus pulled back; fresh each opening; `en`/`uk` | component |
| AC-2 | `features/i18n/messages/progress-dialog-strings.spec.ts` | the 11 keys with the spec text in `en` and `uk`; same key sets | unit |
| AC-2 | `features/goals/hooks/use-update-progress-form.spec.tsx` | `noteLength`, `isNoteOverLimit` at 0, 500, 501 | hook |
| AC-3 | `gate/update-progress-dialog.spec.tsx` | higher, lower, 100, from 100, 0: one `PATCH`, no confirmation, closes, no alert/status; slider + Note kept verbatim; unchanged and invalid text sent as held; both invalidations + `refresh`; focus to section button / `h1` from empty history; Ctrl/Cmd+Enter (field, slider, Note); double press → one call, `aria-busy`; open until invalidation settled | component |
| AC-3 | `features/goals/hooks/use-update-progress-form.spec.tsx` | body, version, R9 opening values, lock, invalidation keys + `refresh`, close after settle, `leave` before close, `forgetOpener` only for `data-empty-history` | hook |
| AC-3, 4 | `features/goals/requests/patch-update-goal-progress.spec.ts` | URL with encoded id, JSON body; `200` → `updated`; accepted `401` → `session_ended`; unaccepted `401`, 400/403/404/409/422/500, throw, bad body → `unexpected`; no repeat | unit |
| AC-4 | `gate/update-progress-dialog.spec.tsx` | 500, network, timeout, 400, 403, 404, 409, 422: open, `role="alert"` banner in dialog, values kept, Save enabled + focused, one call; same `version` on retry; opening version kept after re-read; `session_*` → redirect, no banner; `uk` banner | component |
| AC-4 | `features/goals/hooks/use-update-progress-form.spec.tsx` | failure flags, no close, settles queries; network error then retry; session end does nothing else | hook |
| AC-5 | `gate/update-progress-dialog.spec.tsx` | Esc, outside click, close control × unchanged (no question) and changed (asks); change kinds (number, slider, invalid, empty, Note); unchanged kinds (moved back, `040`, slider back); Stay keeps values; Discard closes, focus to opener; Cancel no question; saving: Cancel, close, Esc, outside inert; Enter slider → field → Note never saves; Note Enter adds a line | component |
| AC-5 | `features/goals/hooks/use-update-progress-form.spec.tsx` | guard armed (`'dialog'`) for 8 value cases (C3), disarmed when moved back, discard closes; Cancel `leave` + `close`; dismiss `request(close)` | hook |
| AC-6 | `features/goals/schemas/update-goal-progress-schema.spec.ts` | `progressVectors.progress` accept/reject (ADR-004); non-number types; absent `note` → `null`; verbatim note; non-string note; `version` 0, 1, 2147483647, 2147483648, 1.5; unknown keys stripped | unit |
| AC-6 | `features/goals/utils/parse-update-goal-progress-body.spec.ts` | rebuilt body; 11 invalid shapes → `validation_failed`, no `fieldErrors` | unit |
| AC-6 | `lib/api/update-goal-progress.spec.ts` | URL, `PATCH`, Bearer, `no-store`, timeout, only the three keys; `200` → `{ id }`; bad `200`; only `401 session_*` kept; every other status incl. `400`, `403`, `404`, `409`, `422` → `unexpected` (C1); token failure; no log | unit |
| AC-6 | `app/api/goals/[id]/progress/route.spec.ts` | foreign Origin → `403`; 15 invalid bodies → `400`, no NestJS call; rebuilt body, absent/null/verbatim `note`; `200 { id }`; failures → `500 unexpected`; `401` ends the session; throw; no log or token leak | route |
| AC-6 | `app/api/goals/[id]/progress/route.int-spec.ts` | seeded session, stubbed `fetch`: `200` path and sent body; `400` without a call; `401 session_*` clears the session; `409/422/403/500` → `500 unexpected`, session kept; no token in answers | int |
| AC-1–5 | manual (Chrome) | see **Manual check** | manual |

## Stubs

Only so the tests compile; IMPLEMENTATION replaces them. Throwing: `features/goals/utils/parse-progress-text.ts`,
`utils/parse-update-goal-progress-body.ts`, `schemas/update-goal-progress-schema.ts`,
`requests/patch-update-goal-progress.ts`, `hooks/use-update-progress-form.ts`, `lib/api/update-goal-progress.ts`,
`app/api/goals/[id]/progress/route.ts` (no `withSameOrigin`, so the Origin cases fail), and
`canUpdateGoalProgress` in `utils/goal-view-state.ts`. Rendering nothing or the children:
`gate/update-progress-trigger.tsx` (null), `gate/update-progress-dialog.tsx` (children). Also changed:
`features/goals/types.ts` (+`UpdateGoalProgressBody`, `UpdateGoalProgressOutcome`, `UpdateProgressGoal`),
`features/goals/server.ts` (+export `parseUpdateGoalProgressBody`). Not stubbed: `update-progress-form.tsx`
(no spec imports it), the i18n keys, `goal-progress.tsx` `action`, `goal-progress-history.tsx` `emptyAction`,
`.section-heading-row`, `NOTE_MAX` (no test of its own; the contributions specs cover its four importers).
Stubs leave `no-unused-vars` warnings on their `_` parameters; the new specs leave none.

## Red run

`pnpm exec vitest run src` in `apps/web`: exit 1, 300 failed, 9990 passed (the rest of the suite). Every
new case fails; no new case passes. The existing goal-details cases listed above fail on their new
expectation (`['Archive']` → `['Archive', 'Update Progress']`).

- `update-goal-progress.spec.ts` 33, `patch-update-goal-progress.spec.ts` 15, `update-goal-progress-schema.spec.ts` 35,
  `parse-progress-text.spec.ts` 26, `parse-update-goal-progress-body.spec.ts` 13, `use-update-progress-form.spec.tsx` 32,
  `route.spec.ts` 42: the stub call throws `not implemented`.
- `goal-view-state.spec.ts` 8: `canUpdateGoalProgress` throws.
- `progress-dialog-strings.spec.ts` 12: key missing in `en` and `uk` (undefined → text).
- `update-progress-trigger.spec.tsx` 3 and `update-progress-dialog.spec.tsx` 61: no "Update Progress" button
  (stub renders nothing).
- `goal-details.spec.tsx` 16: three `update` cases (button list lacks Update Progress) and 13 new ones (button absent).
- `goal-progress.spec.tsx` 2: no heading-row `.section-heading-row`, no `action`. `goal-progress-history.spec.tsx` 2: no `emptyAction`.
- `pnpm --filter @archipelago/web test:int`, `route.int-spec.ts` 13: `not implemented` (DB up, migrations applied).
- `tsc --noEmit`: two errors, the missing `action` and `emptyAction` props (red until implemented).

Before the red run the specs were run against a throwaway implementation (not kept) to prove their
selectors, then the stubs were restored: 0 failures except one case, whose throwaway implementation
showed the live prop instead of the opening read (spec AC-2, "from the opening read").

## Green on entry

None. Absence cases are paired with an Active control so they fail now.

## Manual check (D-05-06, plan row AC-1–5)

Status: `not met`. Chrome, at acceptance. Steps: open an Active Goal; Tab to Update Progress and Enter;
check a visible focus ring on the slider and on the field; Tab slider → field → Note → Cancel → Save
Progress → Close, Shift+Tab back; arrows move the slider; Enter walks field to Note and never saves;
Ctrl/Cmd+Enter saves; at 320 px the button and the dialog show no horizontal scroll. Evidence: the
owner's observation per group (ring, Tab/Enter path, 320 px), not a bare "met".

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/api/goals/[id]/progress/route.int-spec.ts` | ca61437a6075921b13ca1b723290e93649213cc083fdfaef9e688da9c7dd2e48 |
| `app/api/goals/[id]/progress/route.spec.ts` | 3b2a9daf3b204a4632caf3c8cbec3d984e4a731852c730c7d5e66b8f4fe65099 |
| `gate/goal-details.spec.tsx` | 793f3204e2ac12c877aeaef93917c99b8162d1e76c9876cf0df2220cc991b471 |
| `gate/goal-progress-history.spec.tsx` | e3d60fa861b3bcd251e050191725fa22b89aab9c7d5636d1bf3136d2050a45b0 |
| `gate/goal-progress.spec.tsx` | 63b575b25cf6869cadd502f9b8ce69f173dca5bcade02ecfcf9a250c0d9154dd |
| `gate/update-progress-dialog.spec.tsx` | 1bd8bae1791210653e0ec707cff338addfffb3aad31bf3c6ca46574b6d28c5cc |
| `gate/update-progress-trigger.spec.tsx` | db789fb57e77986d78e03e02647d64eb5e6de30e9571e1529e5007be8d9868fb |
| `features/goals/hooks/use-update-progress-form.spec.tsx` | 7eb98fd879a59a544ed6a37f66377f1871d0c00b9e902d2c3a695cde9912a646 |
| `features/goals/requests/patch-update-goal-progress.spec.ts` | 28f21908634565c2c1cff6149d633bc396d6f050985656cad83e8c29a7124eb4 |
| `features/goals/schemas/update-goal-progress-schema.spec.ts` | c4a1afa868619a72ae00e85d68c6a70b86bf9f4cc591e711515c51151cbecb24 |
| `features/goals/utils/goal-view-state.spec.ts` | 38cecd71b83e3b91a08505a1319420244e4a9d2782e96578ada2dcc0a00e12e0 |
| `features/goals/utils/parse-progress-text.spec.ts` | 7929cf53af85e5ee91df5157629b83ed3c20fc80b45b3acaafcbe924696840b7 |
| `features/goals/utils/parse-update-goal-progress-body.spec.ts` | 34fdf9acee17306e334d3c047ea42a7aee49a901e9d25723f62a0694052a38ac |
| `features/i18n/messages/progress-dialog-strings.spec.ts` | aa6d774e7d0144dc6b57b9332ce1f93df5e47dbc3745a4a372a2fd9326161cba |
| `lib/api/update-goal-progress.spec.ts` | 0572d7a13919f6f67b1ccc50a3339bccc86ec18259686feee2aa251821ba7552 |
