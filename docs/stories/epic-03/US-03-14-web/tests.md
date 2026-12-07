---
artifact_type: test_report
story: US-03-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-05T21:13:30Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/plan.md, version: 1 }
feedback:
  - { at: 2026-12-05T21:11:28Z, from: IMPLEMENTATION, key: test_gap }
---

# US-03-14-web — Tests

All files are existing specs changed on purpose (D-03-36; spec "Tests changed on purpose"), so every Level cell is `update`. New cases sit in them; no new file. Paths are under `apps/web/src/features/goals/` except `page.spec.tsx` = `apps/web/src/app/[locale]/(protected)/goals/create/page.spec.tsx`.

## Feedback addressed

| Finding                                                                    | Change                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TG-1 (`page.spec.tsx`, 3 tests expecting the Project combobox preselected) | Rewritten to the locked text (D-03-36, AC-1): group "Project" with the Project name and the hint `goals.edit.projectHint`, no Project combobox; server-HTML case asserts the same in `renderToString` markup (container attached to `document` so `aria-labelledby` resolves); Activity case keeps the empty manual select before, the locked text after `?projectId=`. Back-link assertions kept. Other tests of the file unchanged. |

## Tests

| AC         | Test file                                 | Test name (short)                                                                                                      | Level                |
| ---------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------- |
| AC-1       | `components/goal-fields.spec.tsx`         | text kind with `showProgress` true shows Progress 0%, no select; select kind with false hides it; Edit-like text+false | component, update    |
| AC-1       | `components/goal-fields.spec.tsx`         | registration order for the text kind (`showProgress: false`)                                                           | component, update    |
| AC-1, AC-5 | `components/create-goal-form.spec.tsx`    | locked Project as `en`/`uk` text with hint, no select, Progress 0%, no focusable element in the group                  | component, update    |
| AC-1, AC-5 | `components/create-goal-form.spec.tsx`    | name `<b>Plan</b>…` rendered as text (BR-032), `wrap-anywhere`                                                         | component, update    |
| AC-1, AC-2 | `components/create-goal-form.spec.tsx`    | server HTML + hydration: locked text (no select), placeholder select unchanged                                         | component, update    |
| AC-1, AC-2 | `components/create-goal-form.spec.tsx`    | Tab Name → Priority; Enter in Name focuses Priority, sends nothing                                                     | component, new case  |
| AC-2       | `components/create-goal-form.spec.tsx`    | locked id sent in one request by button, Ctrl+Enter, Cmd+Enter; `/en/goals/g-1`, no toast                              | component, update    |
| AC-2       | `components/create-goal-form.spec.tsx`    | leave guard: lock alone asks nothing, a changed Name asks                                                              | component, update    |
| AC-1, AC-2 | `hooks/use-create-goal-form.spec.tsx`     | `lockedProject` = Project of `initialProjectId`, undefined without it                                                  | unit, update         |
| AC-2       | `hooks/use-create-goal-form.spec.tsx`     | locked id sent with no registered `projectId` control (RHF keeps the default)                                          | unit, update         |
| AC-2       | `hooks/use-create-goal-form.spec.tsx`     | does not arm for the lock alone; arms for Name; leaves when changed back                                               | unit, update         |
| AC-4       | `hooks/use-create-goal-form.spec.tsx`     | 409 unlocks: `lockedProject` undefined, others offered in order, error, no toast; return target kept                   | unit, update         |
| AC-4       | `hooks/use-create-goal-form.spec.tsx`     | none left: `offeredProjects` `[]`, error stays; next submit "Choose a project." then creates in chosen Project         | unit, update         |
| AC-4       | `components/create-goal-form.spec.tsx`    | text → required select of the remaining Projects, error, focus, values kept, no toast                                  | component, update    |
| AC-4       | `components/create-goal-form.spec.tsx`    | Cancel stays on the origin Project; resubmit refused locally, then created in the chosen Project; none left            | component, update    |
| AC-1       | `page.spec.tsx`                           | "opens with the Project of the query locked as text and its name in the back link"                                     | page, update         |
| AC-1       | `page.spec.tsx`                           | "sends the Project of the query locked as text in the server HTML"                                                     | page, update         |
| AC-1       | `page.spec.tsx`                           | "locks the Project when the kept page of /goals/create is reopened with ?projectId= (Activity)"                        | page, update         |
| AC-3       | existing manual-select, gate, banner      | unchanged and green on entry (no `initialProjectId` select, placeholder, unusable id, wizard, Activity)                | component, unchanged |
| AC-5       | `goal-project-text.spec.tsx`, i18n parity | unchanged; 320 px stays a class/markup check, real viewport is US-03-15-ops                                            | component, unchanged |

Not tested at unit level: focus after unlock in the hook alone (the effect runs when the select mounts); the component test "replaces the text by the required Project select" covers it with a real select. Manual check (plan Checks, human at HUMAN_ACCEPTANCE; evidence: screenshot): open Create Goal from a Project Details button, confirm the text Project and Tab Name → Priority; archive the Project in another tab, submit, confirm select, error and focus. Status: `not met`.

## Stubs

None. `lockedProject` and `showProgress` do not exist yet; the specs fail on their absence (TypeScript errors on the new prop are expected until IMPLEMENTATION; Vitest does not typecheck).

## Red run

`pnpm exec vitest run` on the three files (in `apps/web`): exit 1, 20 failed, 147 passed (the rest is the unchanged, green manual-select behavior).

- goal-fields: "Progress 0% under the text kind when showProgress is true" (no Progress for the text kind); "hides Progress when showProgress is false" (select kind still shows it).
- hook: "locks the Project…", "sends the locked Project id…", "does not arm for the lock alone…", "unlocks a locked Project…" (`lockedProject` undefined).
- form, locked: "shows the Project as en/uk text…", "renders a Project name as text…", "shows the locked Project as text in the server HTML…" (no group "Project", a select instead).
- form, submit: three "sends the locked Project id…" cases (a combobox still exists).
- form, keyboard: "tabs Name to Priority…", "Enter in Name moves to the Priority group…" (focus lands on the Project select).
- form, guard: "asks nothing for a locked Project alone…" (no locked group).
- form, refusal: four "from a locked Project" cases (no locked group before the submit).

## Green on entry

Re-entry (TG-1): the three rewritten `page.spec.tsx` cases pass on entry because IMPLEMENTATION already renders the locked text (`create-goal-form.tsx`); against the base commit they fail (no group "Project", a combobox instead), the same reason as the form cases of the red run above. Check: `pnpm exec vitest run goals/create/page.spec` (in `apps/web`): 6 passed. Full `apps/web` suite: 388 files, 6659 tests passed, exit 0.

Round 1: unchanged AC-3 cases stay green by design; the placeholder hydration case is the unchanged manual-select state.

## Test file hashes

| Test file                                                          | SHA-256                                                          |
| ------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `apps/web/src/features/goals/components/create-goal-form.spec.tsx` | d7b31000c8ac478b22e1a10ed182067ffcd58a1dea10e19056d16f26410d40be |
| `apps/web/src/features/goals/components/goal-fields.spec.tsx`      | 5df62c84008d8d50f71f999eab4d4d1f18a495b3556bb533c7e94ed5bb216ede |
| `apps/web/src/features/goals/hooks/use-create-goal-form.spec.tsx`  | 82e6efb66015335d731502050a96dd500bc72ba3d379e461a8b4f24845a7ac57 |
| `apps/web/src/app/[locale]/(protected)/goals/create/page.spec.tsx` | 8b29b37b00f30b873934258d605a585c0f06eef05bc9affc71727059b2793c4d |
