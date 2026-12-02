---
artifact_type: specification_review
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T20:51:48Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-20-web — Specification review

## Verdict

PASS. The spec names one cause with evidence from the code and the Next docs before the fix. It
covers AC-1…AC-5 and every clarification decision, and it keeps the fix in `features/i18n`. The
findings below are for PLANNING and TEST_FIRST to apply. None needs a spec change before work goes
on.

## Findings

| #   | Severity     | Area         | Spec location         | Finding                                 | Fix (details below)                             |
| --- | ------------ | ------------ | --------------------- | --------------------------------------- | ----------------------------------------------- |
| F1  | non-blocking | Testability  | Tests → Red proof     | Red proof claims `body` focus           | Red = new-tree control not focused              |
| F2  | non-blocking | Testability  | Tests → Harness       | Keyed Fragment misses Activity reveal   | Harness uses `<Activity>`; switch-back          |
| F3  | non-blocking | Testability  | AC-4 row              | Provider placement in harness unstated  | Place `LeaveGuardProvider` as the app           |
| F4  | non-blocking | Boundaries   | Components → utils    | "Module state, pure" is a contradiction | Client helper; write in handler, read in effect |
| F5  | non-blocking | Testability  | AC-5                  | "Never on body" cannot hold literally   | Assert the end state after the switch           |
| F6  | non-blocking | Faithfulness | Open points → Promote | Mechanism promotion exceeds D-03-10     | Promote only the D-03-10 sentence               |

- **F1.** "On today's code `document.activeElement` is `body`" holds only for the keyed-remount
  harness. jsdom does not blur a focused element that becomes `display: none`. With the optional
  hidden sibling, focus stays on the old button, so the "not `body`" checks of AC-4 and AC-5 would
  pass on today's code. State the red proof as "the chosen control of the new-locale tree is not
  focused". The "not `h1` / not `body`" checks are extra assertions, not the red signal.
- **F2.** Switching back to a visited locale (AC-2, the EN leg of AC-3) most likely reveals the
  cached tree through `<Activity>` rather than mounting a new one. `preserving-ui-state.md` says
  routes are hidden, not unmounted, up to 3, and that an Effect runs again each time the tree
  becomes visible. A keyed `<Fragment>` tests only a fresh mount. An implementation that focuses
  during mount but not on reveal would pass the specs and fail M-5 and M-9. The plan makes the
  harness wrap each visited locale in React's `<Activity mode>` (React 19.3.0 exports it) and adds
  one spec that switches back to an already visited locale. The spec's "may keep a hidden sibling"
  becomes a requirement.
- **F3.** The app renders `LeaveGuardProvider` under the `[locale]` layout (context → Root
  layout), so a switch remounts it too. The plan places the provider inside the per-locale tree,
  as the app does, or says why it does not.
- **F4.** `utils/pending-locale-focus.ts` holds mutable module state, so it is not pure
  (08-file-roles: `utils/` holds pure or browser helpers). It is also bundled into the server
  render of client components. Describe it as a client-side browser helper. The mark is written
  only from the `select` handler and read only in the effect, never during render, so server-side
  module state is never touched (ADR-003).
- **F5.** Between the old tree hiding and the new control mounting, focus is on `body` for a
  moment. Read AC-5, and test it, as the end state after the switch completes.
- **F6.** Promoting the "remember the control, focus it on mount" mechanism into
  `10-localization.md` goes beyond the D-03-10 Promote. It describes how one feature works, which
  `web-patterns.md` → "Adding to the patterns" keeps out of the patterns. Promote only the D-03-10
  sentence into 09a → Keyboard.

## Checked

- Coverage: OK. Story AC-1…AC-5 are in the spec. Clarification C1–C3, A1 and every Spec-checklist item are covered: cause, fix location, focus target per control, Discard, Stay, auth pages, the jsdom mechanism per AC, ADR-003, no `tabindex`, no strings.
- Testability: F1, F2, F3, F5. Each AC has its own row. Error and edge paths are covered: Stay (AC-5), Discard (AC-4), and a mark of another kind or locale (the `pending-locale-focus` spec).
- Context: OK. Every Sources quote is met or named Out of scope (FR-045 keys, NFR-005 dialogs, D-03-01 item 1). Opened at source: D-03-10 (epic-03 `decisions.md`), FR-050 and the NFR-005 block (BRD), D-02-24 (epic-02 `decisions.md`), runbook M-4, M-5, M-9, D-6c, D-7c. The quotes match their sources. No neighbouring BRD bullet sets a focus target after an in-app navigation, so there is no `context_gap`.
- Faithfulness: F6. Nothing else is added, and nothing contradicts D-03-10, FR-050 or D-02-23…25.
- Boundaries: F4. The change stays in `features/i18n`, and the leave guard, `restoreFocus` and `useDropdownMenu` are untouched. The file roles fit 08 (hook, util, types, components), `useMountEffect` comes from `src/hooks`, there is no BFF, no api and no `bff` schema.
- Security: OK. No route, cookie, session or log effect. `setLocaleCookie` is unchanged.
- Contract: OK. There is no api call and no mirrored field.
- Design (web): OK. No mockup panel and no corrections. The UI states are unchanged (closed menu, `aria-pressed`, `lang`). No strings, so `en` and `uk` are untouched.
- Conventions: OK. No new project-wide convention.
- Size and quality: OK. A small story that adds one util, one hook and a test harness. No rule text is copied.
- Risk: OK. `normal` in both the spec and `story.md`.
- Code facts checked: `use-locale-toggle.ts`, `locale-menu.tsx`, `locale-toggle.tsx`, `use-dropdown-menu.ts` (the trigger is focused before the action runs), `use-leave-guard-state.ts` (`handleDiscard` sets `isFocusKept`, then calls `leave()`, then runs the held action), `use-mount-effect.ts`, `types.ts`. The Next docs are cited and exist: `use-router.md` → `bfcacheId`, and `preserving-ui-state.md`.
