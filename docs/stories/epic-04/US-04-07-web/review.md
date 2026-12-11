---
artifact_type: review
story: US-04-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T18:44:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
verdict: PASS
---

# US-04-07-web — Review

## Verdict

PASS. Every check passes, every automated AC has a passing test, and F1 (v1) is resolved. The AC-7 manual check at 320 px is still open for the human (F4).

Previous blocking findings: **F1 resolved**. In `(list)/layout.tsx:20-22` the paragraph is rewrapped at 100 characters (99/97/99) and the words are unchanged. No line in the file is over 100.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 125 files / 2856 tests, web 531 files / 9266 tests passed; build ok |
| lint warnings | – | 3, all outside the diff (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`); none in the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files / 312 passed |
| `node scripts/pattern-check.mjs 44db686` | 0 | 34 files, 0 lines |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `is-editable-contribution.spec`; `contribution-table.spec` (name en/uk, none when finalized/archived, none without `open`); `edit-contribution.spec`; `contribution-edit-gate.spec`; `(list)/layout.spec`; `list-contributions.spec`; `route.spec` (GET) | yes |
| AC-2 | `to-edit-values.spec`; `edit-contribution-dialog.spec` (title, Goal text + hint, prefill, Date focus, `max`, no day-total read, trap, `aria-hidden`); `form-dialog.spec`; `contribution-edit-strings.spec` | yes |
| AC-3 | `use-edit-contribution-form.spec` (exact body, close, invalidate, no toast, saving blocks every close, double submit); `contribution-form-schema.spec`; `parse-update-contribution-body.spec`; `[id]/route.spec`; `update-contribution.spec` | yes |
| AC-4 | `use-edit-contribution-form.spec` (3 date codes under Date, banner codes, same `version`); `to-update-contribution-outcome.spec`; `patch-update-contribution.spec`; `update-contribution.spec`; `[id]/route.spec`; `[id]/route.int-spec` | yes |
| AC-5 | `use-edit-contribution-form.spec` (3 session codes); `patch-update-contribution.spec`; `[id]/route.int-spec` (401 ends the session) | yes |
| AC-6 | `use-edit-contribution-form.spec` (Unsaved Changes by Esc/outside/close, Cancel silent, Enter, focus to row or page title); `edit-contribution.spec` | yes |
| AC-7 | manual (320 px), no evidence | not made (F4) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Readability | `(list)/layout.tsx:20-22` | Doc comment rewrapped at 100. | – |
| F2 | non-blocking | Readability | `hooks/use-edit-contribution-form.ts` vs `use-contribution-form.ts` | Only `clearOnChangeRegister` is shared. These blocks repeat: the `onSubmit` ref lock, `handleCancel`, `handleDateChange`, `focusFirstFailing`/`showFieldErrors`, `isBusy`, the `onSettled` invalidation and `textOf`. Folding them needs a shared base hook, which is a design choice. | For the human: (a) accept, because the hooks differ in Goal handling, `requestId`, day total and refresh; (b) add a follow-up that extracts a shared submit hook. |
| F3 | non-blocking | Correctness | `lib/api/list-contributions.ts` | Plan → Impact says the `latest` read is untouched. It shares `toRow`, which now requires `version` and both `archived` flags, so `latest/route.spec.ts` needed a fixture repair. The generated DTOs mark all three as required. This is an unlisted plan deviation, not a defect. | None. |
| F4 | non-blocking | Correctness | `tests.md` AC-7 | The 320 px manual check has no evidence, and the automated tests do not cover layout width. | The human makes it before accepting (see below). |
| F5 | non-blocking | Readability | `hooks/use-edit-contribution-form.ts:49` | `fixedGoalRef` exists only because `ContributionFormState` requires it; Edit never focuses it. | Optional: make the field optional in `ContributionFormState`. |

Test repairs. Two files differ from their `tests.md` hashes: `contribution-table.spec.tsx` and `use-edit-contribution-form.spec.tsx`. Two specs not in `tests.md` changed: `latest/route.spec.ts` and `to-latest-contributions.spec.ts`. Every change is listed under implementation.md → Test repairs, and each is technical:

- fixture fields that the widened row type requires;
- `clear` Minutes before typing, because of `maxLength=2`;
- holding the PATCH reply so the re-read lands first, which matches `onSettled` returning the invalidation promise.

No expectation changed. The other 22 hashes match.

Boundaries and security:

- The `PATCH` handler mirrors `goals/[id]/route.ts`. It uses `withSameOrigin` and the parsed four-key body. The id is encoded both in the browser request and in the BFF → api call. Failures go through `sessionFailureResponse`, and a thrown error is `500 unexpected`.
- The adapter is `server-only` and uses `getLiveAccessToken`, `no-store` and a timeout. It never throws or logs, and it checks the shape of the `200` body.
- No token or session id reaches the client. No `bff` or schema change was made.
- The Context holds only the user's action (pattern 05).
- The `useEditContribution` throw cannot fire on Goal Details, which uses `GoalContributionTable`, not `ContributionTable`.

Framework: `RouteContext` with Promise `params` and the dynamic segment beside the static `latest/` and `total/` are in `01-app/03-api-reference/03-file-conventions/route.md` and `dynamic-routes.md`.

Readability: the long one-line JSDoc comments (for example `[id]/route.ts:9`) follow existing precedent. `goals/[id]/route.ts:9` has the same form, and the base has 155 such lines. This is not a finding.

## Promote

- **P1**: `apps/web/docs/patterns/03-url-dialogs.md`. Append to the form-dialog paragraph (the one that starts "A form dialog (Add / Edit Contribution, Update Progress)"):

  > An owner that opens the dialog with data (Edit on a row) makes the state with
  > `useFormDialogState()`, passes it as `FormDialog state`, and renders that `FormDialog` after
  > its `children`, never around them, so triggers of another owner keep theirs.
  > `FormDialogContent initialFocus` (a selector) overrides the first-field focus. (US-04-07-web)

  No new index line, because topic 03 already exists.

- **P2**: `docs/architecture/module-map.md`, web `contributions` row (stays `delivered`, `EPIC-04`). Apply it as a substring replacement. In the Contributions List part, after "Finalized badge and no actions on a finalized week's row", insert:

  > ; an Edit icon action on rows of an open week whose Goal and Project are not archived

  Replace the closing "Edit, Delete, Restore: later EPIC-04 stories" with:

  > Edit Contribution (`EditContribution`, a second `FormDialog` owner around the list in the
  > `(list)` layout, through `ContributionEditGate` over `requireToday`; rows open it through
  > `EditContributionContext`; the List's form markup (`ContributionFormView`) with the Goal as
  > fixed text, prefilled from the row, no day-total warning; BFF PATCH /api/contributions/[id]
  > with `date`, `durationMinutes`, `note` and the row's `version`; refused dates under Date,
  > every other failure the dialog banner; invalidates `['contributions']`; no toast); Delete,
  > Restore: later EPIC-04 stories

## For the human

**Before accepting** (AC-7, NFR-006):

1. Run `pnpm dev`, sign in, and open `/en/contributions` in a 320 px viewport with rows in the current week.
2. Screenshot the list with its Edit actions and confirm there is no horizontal page scroll.
3. Open Edit from a row. Screenshot the dialog and confirm there is no horizontal page scroll and that the dialog scrolls inside.

What to look at:

- F2: accept the duplicated submit and cancel logic in the two form hooks, or plan a shared hook.
- Residual risk (by spec, A1): until US-04-13-web, a `stale_write` shows the generic banner and a second Save resends the same `version`. To recover, the user closes and reopens the dialog.
- Follow-ups:
  - US-04-13-web: the cross-week line, the stale reload and "No longer editable";
  - US-04-18-web: the day-total warning in Edit;
  - the keyboard pass for the new row action.
