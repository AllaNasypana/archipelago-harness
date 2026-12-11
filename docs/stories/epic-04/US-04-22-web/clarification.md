---
artifact_type: clarification
story: US-04-22-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T13:15:21Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
---

# US-04-22-web — Clarification

## Questions

### Q1 [scope] — Single-owner hooks and utils of the feature

- **Status:** answered
- **Question:** Do the hooks and utils in `features/contributions/hooks/` and `utils/` that only
  one component uses move into that component's folder (17 files), or do they stay in the
  feature's role folders?
- **Why it matters:** D-04-37 names `src/hooks` and `src/lib/utils`, not a feature's own `hooks/`
  or `utils/`; AC-1 names only components. Moving them roughly doubles the diff, changes the
  paths of their specs, and is the rule US-00-29…31-web will copy.
- **Recommended:** They stay. AC-1 covers components only, and pattern 08's feature layout keeps
  role folders.
- **Answer:** "Stay (Recommended)"
- **Decision:** The feature's `hooks/` and `utils/` files keep their paths; only components and
  their specs move (D-04-39, binds the later feature moves).

### Q2 [scope] — `isDateShape` in the feature's `server.ts`

- **Status:** answered
- **Question:** Does `features/contributions/server.ts` drop `isDateShape` once the route imports
  it from `@/lib/utils/is-date-shape`, or keep a re-export so that `server.ts` exports the same
  names as before (story Notes)?
- **Why it matters:** The story Notes and AC-4 pull in opposite directions. Pattern 08: "`index.ts`
  exports only what other modules use"; after AC-4 nothing outside the feature uses it.
- **Recommended:** Drop it, and read the Notes as "no component export changes".
- **Answer:** "Drop it (Recommended)"
- **Decision:** `features/contributions/server.ts` no longer exports `isDateShape`; the feature and the route
  import it from `@/lib/utils/is-date-shape`. No other export of `index.ts` / `server.ts` changes.

### Q3 [acceptance] — `ISO_DATE` in `lib/api/get-goal.ts`

- **Status:** answered
- **Question:** AC-4 says "no other `DATE_SHAPE` pattern is left". `lib/api/get-goal.ts:34` has
  the same regex as `ISO_DATE`, used to check `deadline`. Does it switch to `isDateShape` too?
- **Why it matters:** AC-4 lists four users and omits this one; a grep-based test of "no other
  pattern" would find it.
- **Recommended:** Include it: the same shape-only check, one line in `lib/api`.
  `lib/utils/is-calendar-date.ts` stays unchanged (a different rule, D-03-16).
- **Answer:** "Include it (Recommended)"
- **Decision:** `lib/api/get-goal.ts` uses `isDateShape` for `deadline` and loses `ISO_DATE`;
  `lib/utils/is-calendar-date.ts` is a different rule and stays.

### Q4 [terminology] — Chains of single-owner components

- **Status:** answered
- **Question:** For a chain of single-owner components (`goal-contributions` → `-gate` → `-view`
  → `goal-contribution-table`), do all the descendants sit flat in the top owner's folder? Does a
  component used by two folders get its own top-level folder?
- **Why it matters:** US-00-27-web had only one level. The answer sets the tree: about 20
  top-level folders with the other 29 components as flat parts.
- **Recommended:** Flat in the top owner's folder, no nested sub-folders; a component with
  importers in two folders gets its own folder (the `dialog-overlay` precedent).
- **Answer:** "Flat in top owner (Recommended)"
- **Decision:** Parts sit flat in the top owner's folder, no nested sub-folders; a component imported from two
  component folders gets its own top-level folder (D-04-40).

## Decisions

- D-04-39 (Q1): a feature's single-owner hooks and utils stay in its `hooks/` and `utils/` —
  recorded in the epic's decisions.md.
- C1 (Q2): `server.ts` drops the `isDateShape` export; the story Notes mean "no component export
  changes".
- C2 (Q3): `lib/api/get-goal.ts` switches from `ISO_DATE` to `isDateShape`.
- D-04-40 (Q4): parts are flat in the top owner's folder; a component shared by two folders gets
  its own folder — recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- Moving anything in `features/contributions/hooks/`, `utils/`, `requests/` or `schemas/`, except
  `utils/is-date-shape.ts` and its spec (AC-4).
- The four `*-context.ts` files in `components/`: they stay flat, paths unchanged (context R2).
- `lib/utils/is-calendar-date.ts` (D-03-16).
- Renaming a component or a part; any visible change or string.

## Needs an ADR

- None.

## Spec checklist

- The move table: every one of the 49 components and 45 specs with its new path — the top-level
  folders (the 14 public components plus the components imported from two folders) and their flat
  parts (D-04-40); specs that match no component go beside the component they render (context R3).
- Import rules after the move (as in US-00-27-web): the feature's relative imports, the
  `../components/<x>` imports from `hooks/` and its specs, and the six `src/test/` harnesses.
- The guard: how `components/component-folders.spec.ts` covers `features/contributions/components`
  (its root is resolved against `src/components/` today) and that flat `.ts` contexts pass.
- `isDateShape`: new file and spec in `src/lib/utils/`, the five users (`get-today.ts`,
  `get-week-of.ts`, `get-goal.ts`, the feature's `get-week-of-date.ts`, `app/api/weeks/of/route.ts`),
  the export removed from `server.ts`, and how "no other pattern is left" is tested.
- AC-3 proof: unchanged expectations in every existing spec; web `lint typecheck test build`.
- What to promote at acceptance (context R10; D-04-39 and D-04-40 into pattern 08).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 extended: "… beside it, flat (no nested sub-folders); a component imported from two
  component folders has its own folder; the feature's `hooks/` and `utils/` files keep their
  paths, as US-00-27-web settled (D-04-35, D-04-39, D-04-40)."
- AC-4 changed: `lib/api/get-goal.ts` added to the users; "no other `DATE_SHAPE` or `ISO_DATE`
  pattern is left" (`lib/utils/is-calendar-date.ts` is a different check and stays).
- Notes changed: "the feature's `index.ts` and `server.ts` export the same names as before, except
  `isDateShape`, which `server.ts` no longer exports".
- `epic_refs` gains D-04-39, D-04-40.
