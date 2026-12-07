---
artifact_type: review
story: US-00-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T09:21:03Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-14-web/tests.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-14-web/implementation.md, version: 2 }
verdict: PASS
---

# US-00-14-web — Review

## Verdict

PASS. Every check passes and every AC has a passing test. The F1 fix, the shared
`.form-actions` class, is in place. Three findings are non-blocking.

## Previous round

| # | Status | Note |
| --- | --- | --- |
| F1 (blocking) | resolved | `.form-actions` is in `styles/components.css:45`. Both forms use it (`create-project-form.tsx:41`, `edit-project-form.tsx:53`). The utility set is nowhere else under `features/projects`. The AC-6 tests assert the class, the DOM order and the Tab order. |
| F2 (non-blocking) | still open | → N1 |
| F3 (non-blocking) | still open | → N2 |

## Checks

The story's diff is `git diff HEAD -- apps packages infra .github` plus the untracked files: 6 modified files and 5 new ones, all in `apps/web/src/`. `8d1d39e`, between the base `191902d` and HEAD, is a separate committed fix of the route specs and is not part of this story. It explains why the 64 unit and 21 integration failures of round 1 are gone.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. Api test: 82 files, 1505 passed. Web test: 279 files, 4163 passed. Web lint: 0 errors, 2 warnings, both old. |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 passed |
| plan: grep for `flex-col-reverse` or the actions set in `features/projects` | 0 | no hits |
| plan: `git diff --stat HEAD` + untracked in `features/auth`, `components/ui` | 0 | empty |

Test hashes: all four files match `tests.md`, and `implementation.md` lists no test repairs.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `next-form-field.spec.ts` (group, skip and other-form vectors); `form-enter-keydown.spec.tsx` "moves the focus"; create and edit "keyboard": Enter, Shift+Enter, Alt+Enter in Name → radio; radio → Description | yes |
| AC-2 | `form-enter-keydown.spec.tsx` "at the last field": → Submit from text and from a group; Enter on Submit submits; a busy Submit keeps the focus. `next-form-field.spec.ts` → `null` after the last field or group | yes |
| AC-3 | `form-enter-keydown.spec.tsx` "in a textarea"; create and edit "Enter in Description adds a line" | yes |
| AC-4 | `form-enter-keydown.spec.tsx` "with Ctrl or Cmd": submits from text, radio, checkbox, select and textarea; `requestSubmit` with a busy Submit; repeated Enter on Submit; type-less button; button, link, select and IME left alone. Create and edit: Ctrl/Cmd validation, one request when pressed twice | yes |
| AC-5 | the four auth specs, unchanged and green; "a form that does not opt in" | yes |
| AC-6 | create and edit: "uses the shared form-actions row…" and "Tab from Description reaches Cancel, then Submit" | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Readability (web AGENTS strict TS) | `lib/utils/next-form-field.ts:52` | `stop.members[0]!` is still a non-null assertion, although spec Open points asks for none. Unchecked casts too: `(from as Field).form` at :43, `(target as HTMLInputElement).form` at `form-enter-keydown.ts:34`. | Keep `first: Field` on `Stop`, or guard the access; narrow with `instanceof` rather than `as`. |
| N2 | non-blocking | Correctness (test) | `lib/utils/next-form-field.spec.ts` | The spec's test list includes "from a `readOnly` field (not a candidate) → the next field". That vector is missing, and the plan matrix dropped it. The fallback at `next-form-field.ts:51-54` is untested. No Project form reaches it. | Add the one vector when the file is next touched. |
| N3 | non-blocking | Readability (DRY) | `next-form-field.ts:3`, `form-enter-keydown.ts:6` | The same five input types are defined twice (`BUTTON_TYPES`, `NON_FIELD_INPUTS`). | Export one set, e.g. from `next-form-field.ts`, and import it. |

Boundaries and security: no BFF, session, cookie, `server-only` or data change. The handler only
reads the key event and moves the focus or calls `requestSubmit()`. Nothing is logged.
Strings: none, so no `en`/`uk` keys. Framework: no Next.js API, file convention or config flag in
the diff. §1: no memoization. §8: pure helpers in `lib/utils` with a type-only React import
(precedent `focusFirstControl`); no hook and no state. §9: the one new set has one home,
`components.css` `@layer components`, with no raw values. §9a: no new interactive element; the
focus rings are unchanged. §10a: `register`, `Field` and the submit guard are untouched;
Ctrl/Cmd+Enter goes through the hook's lock (create test "one request even when pressed twice").
§12: test-only forms stay in the spec files. The `adjacentTabbable` refactor to `isHidden` keeps
the same semantics, and its spec is green. Scope: web layer only; the files match plan rows 1–7.

## Promote

- **P1** — `apps/web/docs/patterns/10a-form-primitives.md`, a new paragraph at the end:
  > A create or edit form opts in with `onKeyDown={handleFormEnterKeyDown}` (`lib/utils`) on its `<form>`. Enter, Shift+Enter and Alt+Enter in a single-line field or radio group focus `nextFormField`: a group is one stop; disabled, hidden and read-only fields are skipped; after the last field the focus goes to Submit, unless Submit is disabled.
  > Ctrl/Cmd+Enter calls `requestSubmit()`, so the hook's guard applies. A repeated Enter on Submit is ignored. A textarea, `select`, button, link and IME composition keep Enter. Auth forms do not opt in.
  > The actions row uses `.form-actions` (`components.css`; Cancel then Submit in the DOM, Cancel drawn first at every width), so Tab follows the picture. (US-00-14-web)
- Index `web-patterns.md` §10a "In one line": no change.
- Module map: none. No feature, module or workflow is added.

## For the human

- **Before accepting:** none. No manual check is planned. US-00-18-ops makes the real-browser
  pass: Enter focus in Chrome, Safari and Firefox, `:focus-visible` on Submit after Enter, and
  IME `keyCode 229` in Safari.
- **Mobile layout change (C6).** Below `sm`, Cancel is now drawn above Submit, unlike the
  Project mockups (`flex-col-reverse`). Correct `docs/design/README.md` or the mockups at
  acceptance, together with P1.
- **Known gaps, not in scope.**
  - A held Enter that starts on a radio moves to Description, and its repeats then add new
    lines there.
  - Enter is prevented on `file` and `color` inputs.
  - US-00-18-ops covers both, or a later story does.
- **In the diff, look at:** the step order in `form-enter-keydown.ts`, and the radio grouping in
  `stopsOf` of `next-form-field.ts`. N1–N3 are small and can be fixed in a Goal form story that
  touches these files.
