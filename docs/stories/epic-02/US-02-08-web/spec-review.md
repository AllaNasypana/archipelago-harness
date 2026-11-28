---
artifact_type: specification_review
story: US-02-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T17:09:40Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-08-web/spec.md, version: 4 }
verdict: PASS
---

# US-02-08-web — Spec review

## Verdict

PASS. v4 keeps in-app exits and tab close guarded during the `stale_write` re-read and takes down only the sentinel. The one gap left, browser Back in that window, is stated and accepted by the owner. No blocking finding remains.

## Previous findings (v2)

| #   | Status   | Note                                                                                                                                                                                                                                                                 |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2  | resolved | Replaced by F9. The guard is no longer off for the window                                                                                                                                                                                                            |
| F9  | resolved | Arm input stays `hasChanges`. A new "sentinel down, still armed" operation in the shared guard keeps `isArmed` and `beforeunload` on. `request()` still holds, and the same-version branch re-pushes once. Back in the window is stated and owner-accepted (see F13) |
| F10 | open     | Non-blocking, for the human at acceptance (Open points)                                                                                                                                                                                                              |
| F11 | resolved | The `stale` close restores focus as after Stay. The remount then moves it to Name, and the same-version branch keeps it                                                                                                                                              |
| F12 | resolved | The window is accepted with its reason (Open points)                                                                                                                                                                                                                 |

## Findings

| #   | Severity     | Area         | Spec location                           | Finding                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                                             |
| --- | ------------ | ------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F10 | non-blocking | Coverage     | AC-3 Discard; Open points               | Carried over: under the C3 Decision wording, Back after a link or toggle Discard goes to the page before Edit. The spec instead lands Back on Edit, as it would without a guard                                                                                                          | Owner question at `HUMAN_ACCEPTANCE`; no spec change                                                                                                                            |
| F13 | non-blocking | Faithfulness | Open points "Decided (F9)"; AC-5        | The owner's answer "a" narrows FR-050 bullet 1 and PRJ-AC-043: browser Back is unguarded during the `stale_write` re-read. That answer is recorded only in spec.md. Neither `clarification.md` nor `decisions.md` holds it, and EPIC-03 forms that reuse the guard would inherit the gap | At `HUMAN_ACCEPTANCE`, record it as an epic decision (for example D-02-26) with source "human, 2026-11-28". Until then the spec's Open points line is its only trace            |
| F14 | non-blocking | Design       | Form wiring `handleCancel`; Open points | Edit's Cancel becomes `router.replace`, so Back skips Edit. This follows story AC-3 literally. Create's Cancel stays `router.push`, so two guarded forms now differ in Cancel history, and a held link Discard still leaves Edit in history (F10)                                        | Keep it. Name the difference for the human at acceptance. If it is kept, promote the Cancel rule (replace vs push) into web-patterns §8 so later create and edit forms pick one |

## Checked

- **Coverage:** OK, F10 aside. AC-1…AC-5 cover story AC-1…5, C1, C2, C3 and D-02-25. Every Spec-checklist item is present: files touched, the dirty rule on all three fields, `leave()` before every self-made exit, the UI states, history, guard cases, no new keys, and the manual checks.
- **Testability:** OK. Each AC has unit, hook or component cases with history and router spies. Error and edge cases have their own rows: changed-back form, modified click, the dialog with `field_errors`, the same-version re-read, the Discard race and a double `leave()`. Manual steps for AC-2, AC-3 and AC-5 are listed.
- **Context:** OK. I re-verified FR-050 (BRD l.648–657, every bullet plus "Not covered"), PRJ-BR-025 and PRJ-AC-043/044/045 (epic l.59, 197–199), and D-02-25 (decisions.md). The quotes match their sources, and nothing binding beside them is missing.
- **Faithfulness:** F13. Nothing is added without support: the drawer and brand link were already guarded by US-02-07-web, and Cancel's `replace` comes from AC-3. The new guard operation falls within the D-02-25 shared-guard change.
- **Boundaries:** OK. There is no BFF, api or `bff`-schema change. Logic stays in the hook (§8), and `window.history` is touched only in the shared guard (§13). There is no manual memoization (§1). I checked the code claims against `use-leave-guard-state.ts`, `use-unsaved-changes-guard.ts`, `use-edit-project-form.ts`, `use-edit-project.ts` and `edit-project-form.tsx`, and they hold (`disarm` does not clear `held`; a second `leave()` can call `back()` twice).
- **Security:** OK. Cookies, CSRF and tokens are untouched, and the session-ended exits still `disarm()` first.
- **Contract:** OK. There is no new api call or mirrored field, and the `patchUpdateProject` outcomes match the code.
- **Design (web):** OK, F14 aside. There is no mockup (design README "No mockup yet"). Foundations "Actions" and D-02-24 focus rules are kept, and the `unsavedChanges.*` keys exist in `en` and `uk`.
- **Next.js citations:** `01-app/01-getting-started/04-linking-and-navigating.md` → "Native History API" exists (l.344). `refresh-reducer.js:78` does use `replace` unless a push is pending.
- **Conventions:** OK. Nothing project-wide is invented.
- **Size and quality:** OK. It is still one web story with no code bodies. The Form wiring section is dense but needed for the plan.
- **Risk:** `normal` in the spec, which matches the story.
