---
artifact_type: review
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:29:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
verdict: PASS
---

# US-05-06-web — Review

## Verdict

PASS — every check passes, each of AC-1 to AC-6 has passing tests, the diff follows spec and plan,
and the one test repair is technical and recorded.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | "All matched files use Prettier code style!" |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 583 files / 10480 tests passed, api 3053 passed; build ok |
| `pnpm --filter @archipelago/web test:int` | 0 | 20 files / 337 tests passed |
| `node scripts/pattern-check.mjs 3a2a8e2` | 0 | nothing found (9 src files, 19 checked for comment width) |
| Lint warnings in the diff | — | none; the 3 web warnings are in `priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx` (not touched) |

## AC coverage

Paths under `apps/web/src/features/goals/` unless stated.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | dialog spec "percent error (AC-1)": 7 texts with `aria-invalid`/`aria-describedby`, no alert; slider kept; cleared by `040` and slider; hook spec live `progressError`; `update-progress-form-schema.spec.ts` | yes |
| AC-2 | dialog spec "same value (AC-2)": hint + Save `aria-disabled`/`aria-describedby` at opening, for `040`, with a Note; removed for another value; not described for invalid text | yes |
| AC-3 | dialog spec "Note errors (AC-3, C2)": 501 after trim (text, red counter, `aria-invalid`), control char, tab/LF accepted, cleared on correction; hook Note 500/501/NUL/DEL | yes |
| AC-4 | dialog spec "blocked Save Progress (AC-4)": click, Enter on Save, Ctrl/Cmd+Enter × 4 causes send nothing, no `role="alert"`; hook blocked submit keeps the banner | yes |
| AC-5 | `update-progress-form-schema.spec.ts` (`progressVectors` progress + note with `stored`); `update-goal-progress-schema.spec.ts`; `parse-update-goal-progress-body.spec.ts`; `app/api/goals/[id]/progress/route.spec.ts` (trim, blank → `null`, own `400`); hook body trimmed + parsed | yes |
| AC-6 | `lib/api/update-goal-progress.spec.ts` (`is_int/min/max` → `progress_range`, note codes kept, other field / `422` unexpected); `to-update-goal-progress-outcome.spec.ts`; `patch-update-goal-progress.spec.ts`; dialog "api field errors (AC-6, C4)" (under fields, values kept, no banner, focus order, cleared per field, banner rows) | yes |

Strings: `progress-dialog-strings.spec.ts` asserts both keys in `en` and `uk`; dialog `uk` rows.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `utils/to-update-goal-progress-outcome.ts:4-10` | `isRecord` and `isCodes` are copied once more; 10 other outcome mappers (goals, contributions, projects, auth) already carry the same two helpers, so this copy follows the feature's established precedent (`to-update-goal-outcome.ts`). | Follow-up, owner's choice: move both to one `lib/utils` helper in a separate cleanup story, or leave as is. |
| F2 | non-blocking | Correctness | `hooks/use-update-progress-form.ts` (`isBlocked`) | After an api `400` on a value the client accepts, Save stays enabled (server errors do not block). Spec → Open points states this on purpose. | None; noted for the human. |

Test repairs: of the 10 test files in `tests.md`, 9 match their SHA-256. `update-progress-dialog.spec.tsx`
differs. The TEST_FIRST snapshot is not in Git, so a full diff was not possible; the recorded
repair is present in "focuses the numeric field first when both fields fail…"
(`type(field(), '1')` → `'{Backspace}'`), and no `.skip`/`.only`/`.todo`/`xit` appears in any of
the 10 files. Typing `1` made `701`, whose live error has the same text as the server error, so
the input was wrong, not the expectation ("clears on its own change"); technical, accepted.

Boundaries and security: the client still talks only to BFF `PATCH /api/goals/[id]/progress`;
`lib/api/update-goal-progress.ts` stays `server-only`, maps fields in the one adapter (pattern 07)
and accepts only `progress`/`note` field errors (anything else → `500 unexpected`); no token, cookie
or logging change; the BFF schema now enforces the Note rule server-side (`boundedTextField`).

Patterns: 01 (no `useMemo`/`useCallback`; per-render `safeParse`), 07, 08 (schema/util/request/hook/
component roles, types in `types.ts`, constant in `constants.ts`), 09 (`.hint-line`, `Info` with
`mt-0.5 size-4 shrink-0`, `text-destructive`; no new class or raw color), 9a (`Button keepFocus
disabled` → `aria-disabled`, handler ignores), 10 (both locales), 10a (codes as Zod messages,
`errorText`, `DescriptionField error`, the stated `Input` ARIA exception), 12 hold. The percent
error `p` repeats `Field`'s `text-sm text-destructive` (spec → Design asks for "the `Field` error
look"); the same two utilities already stand in 6 files, so this is not raised (§9).

Framework: no Next.js API added; the plan's cited
`01-app/03-api-reference/03-file-conventions/route.md` exists in `node_modules/next/dist/docs`.
Scope: `apps/web` only.

## Promote

None. Validation while typing is this dialog's README correction, not a pattern; the adapter
mapping to a client code already sits in pattern 10a; no module-map row changes (the `goals` row
already names Update Progress). The numeric `Input` setting its own `aria-invalid` /
`aria-describedby` (outside `Field`, beside the slider) is the spec's one-off exception to 10a for
this dialog, not a rule for other features.

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- Look at `use-update-progress-form.ts`: `isBlocked` uses the live codes only, while the shown
  error also includes a server error (F2).
- `errors.control_characters` still names line breaks and tabs, which a Note keeps (spec → Out of
  scope); a copy fix of the shared key is a follow-up.
- F1: a cleanup story could fold the eleven `isRecord`/`isCodes` copies into one helper.
