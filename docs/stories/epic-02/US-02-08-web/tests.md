---
artifact_type: test_report
story: US-02-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:25:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-08-web/plan.md, version: 1 }
---

# US-02-08-web — Tests

Paths under `apps/web/src/`. Case names carry the AC tag.

## Tests

| AC | Test file | Test names (new `describe`) | Level |
|---|---|---|---|
| 2, 5 | `lib/utils/leave-listeners.spec.ts` (rewritten) | `attachUnloadConfirm` (prevents only while attached; remover twice); `attachBackListener` (calls `onBack` only while attached; independent of the unload confirm) | unit |
| 4, 5 | `hooks/use-leave-guard-state.spec.tsx` | "an application exit with a request held": `disarm()` / `leave()` close the dialog, Discard cannot run the exit, no focus pull. "leave races": second `leave()` → one `back()`; `leave()` during Discard's pending `leave()` → held exit never runs. "dropSentinel": one `back()`, armed, `beforeunload` kept, popstate asks nothing, `request()` holds; closes dialog + focus as Stay; not on sentinel → no `back()`; `arm()` after → one push + Back listens; `arm()` while pending waits; `leave()` shares the pending pop | unit (hook) |
| 1, 3-5 | `features/projects/hooks/use-edit-project-form.spec.tsx` | "leave guard wiring": null Description arms nothing; arms per Name / Priority / Description / added space; changed back → `disarm` + `leave`; `updated` and `archived` → `leave()` resolves before `replace` (once); `handleCancel` order; `stale` → `dropSentinel` before `onStale`, no `leave`/`disarm` while `isStale`; hidden during the pop → no `onStale`; re-arm once with edits, none without | unit (hook, spy guard) |
| 1-4 | `features/projects/components/edit-project-form.spec.tsx` | "leave guard": back link / sidebar / logo / language toggle ask only when changed (+ `beforeunload`); Log out; focus on Stay; Stay and Escape keep values and errors; Discard → one `back()` then the push, opening values after hide/show; browser Back → Discard runs one `back()`; Cancel changed / clean / changed-back; Ctrl and Meta click stay a link; Save `updated`; `project_archived` | component, real provider |
| 1, 4, 5 | `features/projects/components/edit-project.spec.tsx` | "leave guard": dialog open + `updated`, + `project_archived`, + `stale_write` (back before refresh, clean remount, nothing pushed); Discard under way + `updated`; slow re-read (dialog, `beforeunload`, popstate silent); same-version re-read (toast, edits, one more `pushState`, dialog works); dialog + field error stays open | component, real provider |
| 1 (outside click) | not added | covered by `unsaved-changes-dialog.spec.tsx` (`onOpenChange` → Stay), unchanged | n/a |

### Manual checks (real browser; recorded `not met`; made at HUMAN_ACCEPTANCE; no hash)

| AC | Steps | Evidence |
|---|---|---|
| 2 | Edit Project, change a value: close the tab, reload, type a URL, follow an external link. Repeat with no change | Result per step: browser confirmation shown / not shown |
| 3 | From the list and from Details: Edit, Cancel; Edit, change, Save: one Back reaches the page before Edit. Change a value and back: one Back leaves Edit. Discard via link, back link, sidebar, drawer, brand link, language toggle (Back lands on Edit), browser Back (page before Edit), Log out (page before Edit) | Result per step: page reached after one Back |
| 5 | Force `stale_write`, reload: one Back leaves Edit. Slow the re-read, click the sidebar: dialog opens | Result per step |

## Stubs

Only so the tests compile; IMPLEMENTATION fills or removes them.

- `lib/utils/leave-listeners.ts`: `attachUnloadConfirm`, `attachBackListener` throw `not implemented` (`attachLeaveListeners` kept).
- `providers/leave-guard-context.ts`: `LeaveGuard.dropSentinel` added.
- `hooks/use-leave-guard-state.ts`: `guard.dropSentinel` rejects `not implemented`.
- `features/projects/hooks/use-edit-project-form.ts`: `handleCancel` throws `not implemented`, returned by the hook.
- `test/fake-leave-guard.tsx` (test helper, plan row 6): `dropSentinel: vi.fn(() => Promise.resolve())`.

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1, 5 files failed, 50 tests failed (all new), 269 files green. `tsc --noEmit` clean; `eslint` 0 errors (4 unused-parameter warnings on the stubs).

- `leave-listeners.spec.ts` (4): `not implemented` stubs.
- `use-leave-guard-state.spec.tsx` (11): dialog stays open after `disarm()` / `leave()` (D-02-25), focus pulled, second `back()` call, Discard still runs its exit, `dropSentinel` not implemented.
- `use-edit-project-form.spec.tsx` (11): `arm` never called, `leave` not called before `replace`, `handleCancel` not implemented, `dropSentinel` not called.
- `edit-project-form.spec.tsx` (17): `beforeunload` not prevented / no dialog (guard not armed); Cancel does not replace; no `back()` before the Save replace.
- `edit-project.spec.tsx` (7): no dialog opens over the in-flight Save; no `back()` before `refresh`.

## Green on entry

None. The Ctrl/Meta-click case ends with a plain click that fails now, so it is red too.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| `apps/web/src/lib/utils/leave-listeners.spec.ts` | 0b9a8b82fe27b970d33d1237bca3874ecac7b579aa7358aeb9c4d01980cc1b93 |
| `apps/web/src/hooks/use-leave-guard-state.spec.tsx` | 17188bb2b70233b3cdbf3f1cfb520bdd69720e1199d1c1f57d1af5b333716c4f |
| `apps/web/src/features/projects/hooks/use-edit-project-form.spec.tsx` | 9a2f8d8d74f43d6ffff9d0db6aa6941f78e1689fb5bd5d1e2af3c59e83ed3bc4 |
| `apps/web/src/features/projects/components/edit-project-form.spec.tsx` | 985d8c5a6165900bd48ff75c3cbabe35869d7fd94e268b38efdcfb91ed682d2e |
| `apps/web/src/features/projects/components/edit-project.spec.tsx` | 40a643a3387b39d818294e1281e467a35755a199dbf3acca62991d7a8010b875 |
| `apps/web/src/test/fake-leave-guard.tsx` | 46b79b16791cf12a963b563715af00b928b4d85f42906793100e752e8a4e81d0 |
