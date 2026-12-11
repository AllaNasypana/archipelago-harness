---
artifact_type: implementation_plan
story: US-04-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T16:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
---

# US-04-12-web — Plan

## Approach

The Contributions section already sits in the `GoalDetails` slot (D-04-29). A new owner
`GoalAddContribution` (a `FormDialog`) wraps that section's `<Suspense>`, so a re-read swaps the
trigger and never the open form. The server gate reads `requireGoal` and `requireToday` in parallel,
derives `add | completed | none` with one pure function, passes the trigger or the Completed line
into the view, and always renders the dialog, so the refresh after a Goal refusal never unmounts it.
The List's `ContributionForm` gets a fixed-Goal mode instead of a second form, and the hook's
`useSavedContribution()` call moves to the List's dialog as an `onSaved` option, so Goal Details
needs no `SavedContributionContext` (C2). No api, BFF or `lib/api` change.

## Changes

Paths under `apps/web/src/`; `c/` = `features/contributions/`. Order: types → utils → hook →
components → styles → strings (pattern 08).

1. `features/goals/index.ts` (modify): also export `requireGoal` (contributions → goals, like `requireToday`). AC-1, 4.
2. `c/types.ts` (modify): `FixedGoal = { id; name; projectName }`, `GoalContributionFormData = { today: string; goal: FixedGoal }`, `GoalAddState = 'add' | 'completed' | 'none'`. AC-1, 4, 6.
3. `c/utils/goal-add-state.ts` (create): `goalAddState(goal: GoalRead, today: string | null): GoalAddState`. Goal or Project archived → `none`; Completed → `completed`; today `null` → `none`; else `add`. AC-1, 4.
4. `c/utils/to-goal-contribution-form.ts` (create): `toGoalContributionForm(goal: GoalRead | null, today: string | null): GoalContributionFormData | null`; `null` if either is `null`. Only display data reaches the client. AC-1, 6.
5. `c/hooks/use-contribution-form.ts` (modify): `useContributionForm(data, options?: { fixedGoal?: FixedGoal; onSaved?: (saved: SavedContribution | null) => void })` (answers F4). Drops `useSavedContribution`; calls `onSaved?.(outcome.saved)` where `report` was. Fixed mode per D2–D4. Also returns `fixedGoal` (opening value) and `fixedGoalRef: RefObject<HTMLDivElement | null>`. AC-1, 2, 3, 5, 6.
6. `c/components/contribution-form.tsx` (modify): props `{ form; fixedGoal?; onSaved? }` passed to the hook. When the hook returns `fixedGoal`, render the fixed-Goal block (below) in place of the Goal `Field`/`Select`; the rest is unchanged. If the file passes ~220 lines, the block moves to `contribution-fixed-goal.tsx`. AC-1, 5, 6.
7. `c/components/add-contribution-dialog.tsx` (modify): reads `useSavedContribution()` and renders `<ContributionForm form={form} onSaved={report} />`; List behavior unchanged, the hook still throws without its Provider (pattern 05). AC-5.
8. `c/components/add-contribution-trigger.tsx` (modify): props `{ className?; variant?: 'default' | 'outline' }`, `variant` goes to `Button`. AC-1.
9. `styles/components.css` (modify): add `.hint-line` (`flex items-start gap-2 text-sm text-muted-foreground`); the icon keeps `mt-0.5 size-4 shrink-0` in JSX. The set now has a second use (F1, pattern 09). AC-4.
10. `features/goals/components/goal-progress.tsx` (modify): the locked `<p>` uses `hint-line`; no visual change. AC-4.
11. `c/components/goal-contribution-locked.tsx` (create): `GoalContributionLocked()`, a `<p className="hint-line">` with `Lock` (`aria-hidden`) and `messages.contributions.goalSection.completedLocked`. AC-4.
12. `c/components/goal-contributions-skeleton-body.tsx` (create): `GoalContributionsSkeletonBody()`, the summary bar, three rows and the sr-only status moved out of the skeleton. AC-1.
13. `c/components/goal-contributions-skeleton.tsx` (modify): frame + body, the server `<Suspense>` fallback with no action (C3); output unchanged. AC-1.
14. `c/components/goal-contributions-frame.tsx` (modify): optional `action?: ReactNode` in the heading row, `notice?: ReactNode` under it. AC-1, 4.
15. `c/components/goal-contributions-view.tsx` (modify): optional `action`, `notice`. Loading renders the frame (with both) around `GoalContributionsSkeletonBody`: one frame, one tree position in every state, so the trigger never remounts and the opener stays connected. AC-1, 3, 4.
16. `c/components/goal-contribution-dialog.tsx` (create): `GoalContributionDialog({ form }: { form: GoalContributionFormData | null })` (client). `useFormDialog().isOpen ? <ContributionForm form={{ today, goals: [] }} fixedGoal={goal} /> : null`; no `onSaved`. AC-1, 3, 6.
17. `c/components/goal-add-contribution.tsx` (create): `GoalAddContribution({ children })` (client), `<FormDialog>{children}</FormDialog>`; no `SavedContributionContext`. AC-1, 3.
18. `c/components/goal-contributions.tsx` (modify): `<GoalAddContribution>` wraps the existing `<Suspense fallback={<GoalContributionsSkeleton />}>` and gate. AC-1, 3.
19. `c/components/goal-contributions-gate.tsx` (modify): `requireGoal(locale, id)` and `requireToday(locale)` in parallel; `state = goal ? goalAddState(goal, today) : 'none'`. Renders `GoalContributionsView` (`add` → `action` = `<AddContributionTrigger variant="outline" className="w-full xs:w-auto" />`; `completed` → `notice` = `<GoalContributionLocked />`) and `<GoalContributionDialog form={toGoalContributionForm(goal, today)} />` always. AC-1, 3, 4, 6.
20. `features/i18n/messages/en.json`, `uk.json` (modify): add `contributions.goalSection.completedLocked` (texts: spec → Strings). AC-4.

Fixed-Goal block (#6; spec → Form → Fixed Goal): label `<p id>` `contributions.form.goal`; box `div`
`role="group"`, `aria-labelledby`, `aria-describedby` (error id), `tabIndex={-1}`, `ref={fixedGoalRef}`,
classes `focus-ring rounded-md bg-muted px-3 py-2 text-sm min-h-10` (F3); `Target` icon `aria-hidden`,
Goal name `wrap-anywhere`, Project `text-xs text-muted-foreground wrap-anywhere`; under it
`fieldErrors.goalId` as `<p id className="text-sm text-destructive">`, no `role="alert"` (pattern
10a). The dialog is a descendant of the owner through the gate, so the owner takes `children` only.

## Impact

- List unchanged: only the saved-entry report moves up one level (#5, #7). The harness
  `renderAddContribution` and `use-contribution-form-saved.spec` render `AddContributionDialog`
  and stay green without edits.
- Existing tests with a changed **expectation** (`update`): `goal-contributions-gate.spec.tsx`
  (mocks `requireGoal` too; the result is view + dialog with `action`/`notice` props) and
  `goal-contributions.spec.tsx` (root is `GoalAddContribution`, Suspense inside).
- Unchanged and must stay green: `goal-contributions-view.spec`, `goal-contributions-skeleton.spec`,
  `goal-progress.spec` (#10, #13, #15 keep their output).
- `requireGoal` is the page's `cache(getGoal)`: one NestJS read. A `null` Goal in the section → no
  button, no line, the view still renders. `notFound()` / `forbidden()` are thrown by the page's gate first.
- No migration, no api-client regeneration, no BFF change.

## Patterns

- §01 React Compiler: no `useMemo`/`useCallback`; state with `useState`/`useRef` as built (#5).
- §03 Dialogs: one `FormDialog` owner above trigger and dialog, local state, no URL change; opener restored by `restoreFocus` (opener, else `main h1`) (#16–19).
- §05 Context: `useSavedContribution` still throws without its Provider; Goal Details has none, the form reports through `onSaved` (#5, #7, #17).
- §06 Suspense: `GoalContributions` stays the boundary with the skeleton fallback; `params` read only inside the gate (#18, #19).
- §07 BFF errors: route unchanged; session end and failure banner as built (#5).
- §08 File roles: types in `types.ts` (#2), pure functions in `utils/` (#3, #4), state and handlers in the hook (#5), one component per file, no logic in JSX (#11–19).
- §09 Styles: the lock-line set gets one home `.hint-line`, used by #10 and #11; `focus-ring` on the box; `wrap-anywhere` on names (#6, #9).
- §09a Interactive elements: the box takes programmatic focus only (`tabIndex={-1}`, not a Tab stop) with a visible ring; the trigger is a `Button` (#6, #8).
- §10 Localization: one new key in `en` + `uk`, the rest reused (#20).
- §10a Form primitives: error is a `p` with an id in `aria-describedby`, no `role="alert"` (#6).
- §12 Tests: the new dialog spec asserts initial focus, Tab wrap, outside `aria-hidden`, focus return; queries by role and name.
- §13 Browser navigation: no URL change; Unsaved Changes on leaving stays the existing `useUnsavedChangesGuard(…, 'dialog')` (#5).
- Module map / D-04-29: `features/goals` never imports `features/contributions` (#1).

## Decisions

- **D1** Fixed mode lives in the hook and form, not a copy of the form: one schema, one `requestId`, one guard.
- **D2** `goalId` default = `fixedGoal?.id ?? ''`, also the opening value: `hasChanges = goalId !== openingGoalId || date !== today || Boolean(hours || minutes || note)` (R6, FR-050). List: `''`, as today.
- **D3** `isRefusedGoalGone` is `false` in fixed mode (its `goals` is empty; the reset would clear the Goal). On a Goal refusal `showFieldErrors` focuses `fixedGoalRef` instead of `form.setFocus('goalId')`, then `router.refresh()` as built. A repeat sends the same `goalId` (AC-6).
- **D4** The open form keeps its opening `fixedGoal` and `today` in `useState`, and the hook returns it; a re-read with `form = null` never swaps the box for the `Select` (F2).
- **D5** The dialog maps `{ today, goal }` to `{ today, goals: [] }` + `fixedGoal`; no union prop, the List call sites change only by `onSaved` (F4).
- **D6** The frame has `action` (heading row) and `notice` (under it): the Completed line is not a button (spec → Components, mockup 07).
- **D7** No new library, ADR, Next.js API or file convention. `router.refresh()` in `startTransition` as built (`01-app/03-api-reference/04-functions/use-router.md`); `notFound()` / `forbidden()` stay in `requireGoal` (`04-functions/not-found.md`, `forbidden.md`).
- **D8** `goalUnavailable` copy ends "Choose another goal"; used as decided (C1), the human may want fixed-Goal copy at `HUMAN_ACCEPTANCE` (F5).

## AC → test matrix

Support: `test/goal-contribution-harness.tsx` (create): the owner, `GoalContributionDialog`, a stand-in
view with the `outline` trigger and an `h1`, the providers of `contribution-form-harness`; reuses
`routeBff`, `bff`, `postCalls`, `sentBody`, `TODAY`.

- **AC-1, 4** unit `c/utils/goal-add-state.spec.ts`: Active + today → `add`; today `null` → `none`; Completed + today → `completed`; Completed + today `null` → `completed`; Goal archived → `none`; Project archived → `none`; Completed + Goal archived → `none`; both archived → `none`.
- **AC-1** unit `c/utils/to-goal-contribution-form.spec.ts`: Goal and today → `{ today, goal: { id, name, projectName } }`; Goal `null` → `null`; today `null` → `null`.
- **AC-1, 4** component `c/components/goal-contributions-view.spec.tsx` (extend): `outline` Add Contribution by role and name in Loading, Empty, Error, populated; none without `action`; `notice` under the heading in each state; entries stay listed; the trigger node is the same across loading → populated.
- **AC-1, 4, 6** component `c/components/goal-contributions-gate.spec.tsx` (`update`): Active → `action` is the `outline` trigger; Completed → `notice` is the locked line, no trigger; Goal or Project archived → neither; today `null` → no trigger, view still rendered; Goal `null` → neither; the dialog is rendered in every case; a session redirect propagates.
- **AC-3** unit `c/components/goal-contributions.spec.tsx` (`update`): root `GoalAddContribution`, Suspense with the skeleton fallback inside, gate with the same `params`.
- **AC-4** component `c/components/goal-contribution-locked.spec.tsx`: `en` + `uk` text, icon `aria-hidden`, class `hint-line`, no button.
- **AC-4** `features/goals/components/goal-progress.spec.tsx` (unchanged): the locked hint still shows.
- **AC-1** component `c/components/add-contribution-trigger.spec.tsx`: default stays filled (List); `variant="outline"` is outline; label `contributions.add.action`.
- **AC-1, 5** component `c/components/contribution-form-fixed.spec.tsx`: dialog by role and name (`en`, `uk`); Goal as text with its Project, no Goal combobox, the block is not a Tab stop; Date = today; initial focus on Hours; Tab / Shift+Tab wrap; outside content `aria-hidden`, dialog not (pattern 12); `max-w-lg`.
- **AC-2** hook/component `c/hooks/use-contribution-form-fixed.spec.tsx`: Esc / outside click / close control with nothing entered → closes without a question; each of Hours, Minutes, Note, Date changed → Stay on Page / Discard Changes; Cancel never asks; a re-render with `form = null` keeps the fixed Goal and `today` (F2).
- **AC-3, 5, 6** component `c/components/goal-contribution-dialog.spec.tsx`:
  - Save: `201` and `200` close the dialog; body `{ goalId, date, durationMinutes, note, requestId }`; `['contributions']` invalidated; focus on the trigger; no toast, no status line, URL unchanged; a new `requestId` on reopen.
  - Trigger removed on re-read, then close → focus on `main h1`.
  - Rest of the dialog: validation under fields; refused date under Date, values kept; failure banner inside with the same `requestId` on the next save, warning above it; Enter moves between fields and does not submit; Ctrl+Enter submits.
  - Refusal for each of `goal_completed`, `goal_archived`, `project_archived`, `goal_not_found`, `forbidden`: `goalUnavailable` under the box, no `role="alert"`, focus on the box, values kept, `router.refresh` called, Save enabled, a second submit sends the same `goalId`.
- **AC-5** existing List specs stay green without edits: `add-contribution`, `contribution-form`, `contribution-saved-*`, `use-contribution-form*`, `contribution-add-action`.
- **AC-5** manual, row in `tests.md`, done at `HUMAN_ACCEPTANCE` (R16): 320 px (trigger `w-full`, dialog fills width with a 16 px margin and scrolls inside, no horizontal page scroll) and the keyboard pass (Tab order, focus on Hours, trap, focus return) on `/goals/[id]`; evidence: a screenshot at 320 px and the keys pressed.

## Checks

Beyond the baseline (`prisma:generate`, `pnpm lint`, `typecheck`, `test`, `build` for `@archipelago/web`):

- `pnpm --filter @archipelago/web lint`: read the warnings for every changed file.
- `pnpm exec prettier --check` on the changed files.
- `pnpm --filter @archipelago/web test -- features/contributions features/goals`.
- `rg "features/contributions" apps/web/src/features/goals` finds nothing (D-04-29 direction).
- The manual row is listed first under "For the human" at REVIEW.
