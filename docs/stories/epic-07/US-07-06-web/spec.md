---
artifact_type: specification
story: US-07-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T19:38:17Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-23T19:37:43Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-06-web — Guide a Current Week without a plan to the next step

## Summary

In a Current Week without a confirmed plan the Dashboard offers the one next step that can succeed.
With tracked time the No Weekly Plan block gets that step and a link to the week's Contributions.
Without time one Empty Dashboard block, chosen by what the Workspace has, replaces the sections under
the Summary Cards.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F3 | Design: the comparison block's actions have no flex wrapper; as in the mockup, the Contributions link stands in its own `p` with `mt-4` under the step's link. No class set is repeated, so "no new class" holds |
| F1, F2 | not changed: non-blocking, left to the human |

## Acceptance criteria

- **AC-1** Given the Current Week has tracked time and no confirmed plan, then Tracked Time is shown and
  the No Weekly Plan block links to the week's Contributions and to one next step: Create Weekly Plan,
  to Weekly Focus of that week, when an eligible Goal exists; otherwise Go to Goals (all Goals) when a
  Project is Active, or Go to Projects (all Projects) when none is. _(AD-AC-24, 25, 26, 28, 29, 49, 50;
  AD-07; BR-025; D-07-04; C2, C3, C4, A1)_
- **AC-2** Given no plan, no Contributions this week and an eligible Goal, then under the cards the Empty
  Dashboard offers Create Weekly Plan and Add Contribution, which opens `/contributions` with its
  dialog. _(AD-AC-27, 28, 29, 51; FR-038; BR-014, BR-022; D57)_
- **AC-3** Given no Project at all, then the Empty Dashboard offers Create First Project, and neither
  Create Weekly Plan nor Add Contribution. _(AD-AC-29; ONB-AC-25, 28; FR-007)_
- **AC-4** Given at least one Active Project and no Goal, archived ones included, then the Empty Dashboard
  names the Active Project when there is one, or gives the number of Active Projects, and offers Create
  First Goal, with the one Project already chosen; no Projects panel. _(AD-AC-52; ONB-AC-26, 28; D58;
  A7; R2, R3, R4, R11)_
- **AC-5** Given no plan, no Contributions this week and no eligible Goal, then with an Active Project
  and Goals the block links to all Goals, and with Projects of which none is Active it links to all
  Projects, whether or not Goals exist; neither offers Create Weekly Plan nor Add Contribution.
  _(AD-AC-29; BR-009, BR-011; D-07-04; README → EPIC-07; C4, A2)_
- **AC-6** Given a read that decides the next step fails, then with tracked time the cards and the block
  stay, with the Contributions link and without a next step; with no time the page's Load error with Try
  again replaces cards and block. These reads are made only for a Current Week without a plan, each only
  when the answer before it leaves the step open. _(epic §11; D-07-03; C1, A1; R6)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Previous Week without a plan: block, Contributions link, status | US-07-07-web; this story keeps what it shows now |
| Who is an eligible Goal (BR-014, BR-022) | the api's eligible Goals read (D-07-03) |
| Weeks with a plan; No Actual Data; the insight links | delivered in US-07-01-web … US-07-05-web |
| Loading skeleton | unchanged (D-07-06, R9) |
| A Dashboard dialog, a Projects panel | D57; D58, A7 |
| Opening the plan's creation form directly | it has no address of its own (R1) |
| Offering onboarding again | ONB-07: the links lead to the standard pages (R2) |
| Keyboard pass in real Safari | US-07-01-ops (D-07-01) |

## Design — web

### Route

`/[locale]/dashboard`, unchanged: same gates, `PeriodBoundary` and redirects. No new Next.js API.
Everything new is server-rendered in `DashboardGate` and holds no client state, so the delivered page
re-read shows the state of that moment (R10).

### The next step

`requireNextStep(locale, hasTime)` reads in this order and stops at the first answer:

| # | Read | Answer | Step |
| --- | --- | --- | --- |
| 1 | `requireEligibleGoals` | `null` | failed: `null` |
| | | at least one Goal | `plan` |
| 2 | `requireAllProjects` | `null` | failed: `null` |
| | | no Project | `first_project` |
| | | none Active | `projects` |
| | | an Active one, with time | `goals`: a Goal exists, since a Contribution needs one and Goals are never deleted |
| 3 | `requireHasAnyGoal`, only without time | `null` | failed: `null` |
| | | `true` | `goals` |
| | | `false` | `first_goal`, with the Active Projects |

With tracked time `first_project` cannot occur, because Projects are never deleted (BR-009); it needs
no guard. An ended session redirects inside each of the three helpers. Only saved records decide the step
and are shown (AD-AC-05; ONB-06, ONB-AC-27, UI-18; D-01-02).

### Components

In `features/analytics/`; `gate/` = `components/dashboard-gate/`.

| File | Change |
| --- | --- |
| `utils/require-next-step.ts` | new, `server-only`. The table above → `NextStep \| null` |
| `utils/next-step-view.ts` | new, pure. `(locale, step, weekStart)` → `NextStepView`; the only place that knows the texts, icons and addresses of the five steps |
| `types.ts` | `NextStep`: union on `kind` (`plan`, `first_project`, `first_goal` with `projects`, `goals`, `projects`); `NextStepView`: `icon`, `title`, `text`, `link: { href, label, isCreate }` |
| `gate/empty-dashboard.tsx` | new, UI only. Props `locale`, `view`, `canAddContribution`. `StateBlock` (card form) with the step's link and, for `plan`, Add Contribution |
| `gate/next-step-link.tsx` | new, UI only. The step's link as a `ButtonLink`, used by both blocks |
| `gate/no-plan-comparison.tsx` | `hasTime` is replaced by `link` (the step's link or `null`); in the Current Week it draws that link, if any, and the Contributions link. Previous Week: same output as now |
| `gate/index.tsx` | the branch without a plan: Current Week → `requireNextStep`, then the block of UI states; Previous Week → no read |
| `components/ui/state-block/index.tsx` | `wrap-anywhere` on the `h2`, since the title can hold a Project's name (pattern 09) |

New exports from `index.ts`: `requireHasAnyGoal` and `goalListHref` of `features/goals`;
`createGoalHref` and `projectListHref` of `features/projects`. Neither feature imports `analytics`.

### Links

| Label | Address | Built by |
| --- | --- | --- |
| Create Weekly Plan | `/<locale>/weekly-focus?week=<weekStart>` | `weeklyFocusHref(locale, { week, tab: 'plan' })` |
| Add Contribution | `/<locale>/contributions?dialog=add` | `addContributionHref(locale)` |
| Create First Project | `/<locale>/projects/create` | path, as in `ProjectListEmpty` |
| Create First Goal, one Active Project | `/<locale>/goals/create?projectId=<id>` | `createGoalHref(locale, id)` |
| Create First Goal, several | `/<locale>/goals/create` | path |
| Go to Goals | `/<locale>/goals?view=all` | `goalListHref(locale, { view: 'all' })` |
| Go to Projects | `/<locale>/projects?status=all` | `projectListHref(locale, 'all')` |
| View the contributions of this week | `/<locale>/contributions` | path; that list's default is the current week |

### UI states

A Current Week without a plan. The header, period pills, date range and badge are the same in all.

| Tracked time | Workspace | Under the pills |
| --- | --- | --- |
| > 0 | eligible Goal | cards; block with Create Weekly Plan, then the Contributions link |
| > 0 | no eligible Goal, an Active Project | cards; block with Go to Goals, then the Contributions link |
| > 0 | no Active Project | cards; block with Go to Projects, then the Contributions link |
| > 0 | a next-step read failed | cards; block with the Contributions link only; no toast, no alert |
| 0 | eligible Goal | cards; `ready` block: Create Weekly Plan, Add Contribution |
| 0 | no Project | cards; `noProject` block: Create First Project |
| 0 | one Active Project, no Goal | cards; `oneProject` block with its name: Create First Goal |
| 0 | several Active Projects, no Goal | cards; `severalProjects` block with their number: Create First Goal |
| 0 | an Active Project, Goals, none eligible | cards; `noActiveGoals` block: Go to Goals |
| 0 | Projects, none Active, with or without Goals | cards; `noActiveProjects` block: Go to Projects |
| 0 | a next-step read failed | `DashboardLoadError` alone, without cards and block |

- Cards: Tracked Time (or "0 min"), Focus and Unplanned "—" with "No confirmed plan", as delivered.
- With time the comparison block keeps its heading, the two disabled pills, title and text.
- At 0 min one block replaces all three sections: no comparison, no pills (README → EPIC-07; R7).
- Loading: unchanged; the reads are inside the gate, so its `PeriodBoundary` fallback covers them.

### Design

- Mockup: `05-dashboard-empty.html` (`no-plan`, `empty`, `no-project`, `one-project`, `projects`,
  `no-eligible`); markup in `dashboard.js` → `emptyDashboard`, `comparison`, `createPlan`.
- Not drawn there: Go to Projects, the block with time and no eligible Goal, the failed read (D-07-04,
  C1, C2). They reuse the drawn blocks.
- Block tone `bg-muted text-muted-foreground` for every step. Icons: `Compass` (`plan`), `Layers`
  (`first_project`, `projects`), `Target` (`first_goal`, `goals`).
- `isCreate` links: `default` variant, `Plus` before the label. Go to Goals, Go to Projects: `outline`,
  `ArrowRight` after it. Add Contribution: `outline`, `Clock` before it. One primary action at most.
- Actions of the Empty Dashboard: `flex flex-col justify-center gap-3 sm:flex-row`. Actions of the
  comparison block, as in the mockup: the step's link, if any, then a `p` with `mt-4` that holds the
  Contributions link, a `Link` with `icon-link` and `ArrowRight`. No wrapper with classes of its own:
  `StateBlock` centres its action.
- No new token, class or dependency. Light theme only (NFR-007).

### Strings

New keys (BR-032). `{project}` through `formatMessage`, the count through `formatPlural` (ADR-020).

| Key under `dashboard` | en | uk |
| --- | --- | --- |
| `comparison.noPlan.viewContributions` | View the contributions of this week | Переглянути внески цього тижня |
| `empty.ready.title` | Nothing is planned or recorded this week | Цього тижня нічого не заплановано й не записано |
| `empty.ready.text` | Choose the goals to focus on this week, or record the time you have already spent. | Оберіть цілі, на яких зосередитеся цього тижня, або запишіть час, який уже витратили. |
| `empty.noProject.title` | Start with your first project | Почніть із першого проєкту |
| `empty.noProject.text` | A project groups your goals. Create one, then add a goal and plan your week. | Проєкт об’єднує ваші цілі. Створіть його, потім додайте ціль і сплануйте тиждень. |
| `empty.oneProject.title` | “{project}” has no goals yet | «{project}» ще не має цілей |
| `empty.oneProject.text` | Add a goal to this project to plan your week and record time. | Додайте ціль до цього проєкту, щоб спланувати тиждень і записувати час. |
| `empty.severalProjects.title` | plural, below | plural, below |
| `empty.severalProjects.text` | Add a goal to one of them to plan your week and record time. | Додайте ціль до одного з них, щоб спланувати тиждень і записувати час. |
| `empty.noActiveGoals.title` | No active goals | Немає активних цілей |
| `empty.noActiveGoals.text` | Every goal is completed or archived. Create a goal, or reopen or restore one, to plan your week. | Усі цілі виконано або заархівовано. Створіть ціль, відкрийте її знову або відновіть, щоб спланувати тиждень. |
| `empty.noActiveProjects.title` | No active projects | Немає активних проєктів |
| `empty.noActiveProjects.text` | Every project is archived. Restore one or create a new one to plan your week. | Усі проєкти заархівовано. Відновіть один із них або створіть новий, щоб спланувати тиждень. |
| `empty.createFirstGoal` | Create First Goal | Створити першу ціль |
| `empty.goToProjects` | Go to Projects | Перейти до проєктів |

`empty.severalProjects.title`, each category with `{count}`:

| Category | en | uk |
| --- | --- | --- |
| `one` | Your {count} project has no goals yet | {count} проєкт ще не має цілей |
| `few` | — | {count} проєкти ще не мають цілей |
| `many` | — | {count} проєктів ще не мають цілей |
| `other` | Your {count} projects have no goals yet | {count} проєкту ще не мають цілей |

- `en` `one` is never drawn but is required by the key parity rule. `uk` drops the mockup's «Ваші»,
  which does not fit `one` (21, 31…; R11).
- Reused labels: `focus.plan.empty.create`, `contributions.add.action`,
  `auth.welcome.createFirstProject`, `contributions.list.noGoal.action` (Go to Goals; its delivered `uk`
  «Перейти до цілей» wins over the mockup's capital letter).
- Removed from both files: `comparison.noPlan.withoutTime`, which nothing shows any more.
- A Project's name is user content and is not translated.

### BFF and data

No BFF route, no TanStack Query (ADR-019), no change of the Dashboard answer (D-07-03). The reads are
delivered server helpers: `requireEligibleGoals` (`@/features/focus`), `requireAllProjects` and
`requireHasAnyGoal` (`@/features/goals`). `requireHasAnyGoal` stands for the Goal counts D-07-03 names:
the same answer in one row (R5). A failure of any kind but an ended session is `null`. The eligible Goals
read of Missing Activity, in a week with a plan, stays as delivered.

### Accessibility

| Topic | Rule |
| --- | --- |
| Names | Empty Dashboard: the title is an `h2`; with time the region keeps its name "Attention Comparison" |
| Semantics | every action is a link with its visible label as the name; icons are `aria-hidden` |
| Tab order | after the period pill Previous Week, the block's links in visual order: the next step, then Add Contribution or the Contributions link; the disabled version pills take no focus |
| Enter | opens the address in Links |
| Not colour alone | title and text carry the state (NFR-005) |
| 320 px | the title wraps inside a Project name without spaces; the actions stack; no horizontal page scroll (NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| The next step: each row of its table | unit (`requireNextStep`) | the step for each answer; with time only `plan`, `goals`, `projects` and the failed reads; `first_goal` holds only the Active Projects when archived ones exist too; `null` for each failed read |
| AC-6: which reads are made | unit (`requireNextStep`) | an eligible Goal or a failed first read: no other read. No "any Goal" read: with time and an Active Project; without time and no Project; with none Active, with or without time |
| Texts and links of the five steps, both locales | unit (`nextStepView`) | title, text, label and address as in Strings and Links; one Project → its name and `projectId`; several → their number and no `projectId`; `uk` titles for 2, 5 and 21 Projects; a name with `{count}` in it is shown as written |
| AC-1: eligible Goal; Go to Goals; Go to Projects | component (gate) | cards with the tracked time, then the region with its delivered title and text, the step's link and the Contributions link (`/<locale>/contributions`), in that order; no other next step |
| AC-2 | component (gate) | "0 min" card, then the `h2` and both links, Add Contribution with its address; no comparison region, no version pills |
| AC-3; AC-4 one and several; AC-5 Goals and Projects | component (gate) | each: cards, then the `h2` and exactly one link in the block; no Create Weekly Plan, no Add Contribution; no other Project name |
| AC-6: failed, with time | component (gate) | cards and block, the Contributions link as the only link; no alert, no Load error |
| AC-6: failed, no time | component (gate) | the Load error with Try again; no cards, no Empty Dashboard |
| AC-6: when no next-step read is made | component (gate) | none in the Previous Week without a plan, in a week with a plan and time, or on a failed Dashboard read |
| Previous Week without a plan, with and without time, both locales | component, existing | `gate/index.spec.tsx`, "in %s on the %s week with %d minutes shows the block and two disabled pills (AC-5)": its Previous Week cases stay as they are |
| Session ended in a next-step read | unit, existing | `require-eligible-goals.spec.ts` "runs the session redirect for %s (AC-7)"; `require-all-projects.spec.ts` and `require-has-any-goal.spec.ts` "lets the session redirect of %s propagate (AC-5)" |
| Strings | unit | the new texts in both files; `withoutTime` is gone |
| Accessibility: keyboard, with time | browser | from the pill Previous Week, Tab reaches Create Weekly Plan, Tab the Contributions link; Enter on each opens Weekly Focus on that week and `/contributions` |
| Accessibility: keyboard, no time | browser | from the same pill, Tab reaches Create Weekly Plan, Tab Add Contribution; Enter on Add Contribution opens Contributions with the dialog open |
| Accessibility: keyboard, one link | browser | one Project without a Goal: from the same pill, Tab reaches Create First Goal; Enter opens Create Goal with that Project chosen |
| 320 px, `en` and `uk` | browser | the block is visible and the page has `scrollWidth <= clientWidth` with time: eligible Goal, no eligible Goal; at 0 min: `ready`, `noProject`, `oneProject` with a name of the longest allowed length and no space, `severalProjects`, `noActiveGoals`, `noActiveProjects` |

The browser rows follow ADR-021. Not measured at 320 px: Go to Projects with time, whose button is
measured in `noActiveProjects`; the block after a failed read, the measured block minus its button; the Load
error, unchanged, a deferred row of `US-07-01-web/tests.md`.

## Open points

- Existing tests this changes; PLANNING lists them. In `gate/index.spec.tsx`: the Current Week cases of
  "DashboardGate without a plan (AC-5)", the case "no plan, no time" of "DashboardGate without a value
  (AC-3)", and every other Current Week case without a plan, since the gate now makes the next-step reads
  there. Also `app-shell-messages.spec.ts` (the whole `dashboard` object) and
  `no-horizontal-scroll.browser-spec.ts` ("Dashboard without a plan without time …" waits for the
  comparison region).
- `dashboardData` in `apps/web/e2e` always creates one Goal. The browser rows need Projects without a
  Goal, a chosen Project name, an archived or completed Goal and an archived Project; the BFF routes
  exist (`POST /api/projects`, `/api/goals/[id]/archive`, `/complete`, `/api/projects/[id]/archive`).
- WebKit: Tab takes Alt, as in the delivered keyboard checks.
- For acceptance: the `analytics` web row of the module map names the next step, its reads and the Empty
  Dashboard.
