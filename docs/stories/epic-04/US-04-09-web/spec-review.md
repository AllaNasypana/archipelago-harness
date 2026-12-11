---
artifact_type: specification_review
story: US-04-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T09:07:16Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-09-web — Specification review

## Verdict

PASS. Spec v2 covers every story AC, C1–C7 and the Spec checklist, and it fits the binding
rules. F1–F7 of v1 are resolved. The four new findings are details the plan must settle; none
needs a spec change.

## Previous findings

| #   | Status   | Where v2 carries it                                                        |
| --- | -------- | -------------------------------------------------------------------------- |
| F1  | resolved | Route: `useTransition`, `isPending` → `aria-busy` on the bar root; AC-1    |
| F2  | resolved | Components: `contribution-filter-grid.tsx` is the one home of the grid set |
| F3  | resolved | AC-6a–c and AC-7a–g; the BFF `GET` has its own AC (AC-7f)                  |
| F4  | resolved | AC-3: the compared value is what the other field shows for the current URL |
| F5  | resolved | AC-6c                                                                      |
| F6  | resolved | Form → Mirrors the api                                                     |
| F7  | resolved | BFF and data: one `searchParamsRecord` feeds the cursor and the filters    |

## Findings

| #   | Severity     | Area        | Spec location                            | Finding                                                                                                                                                                                                                                       | Fix                                                                                                                                                                            |
| --- | ------------ | ----------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F8  | non-blocking | Testability | AC-7d                                    | "Choosing a Project drops a `goalId` that is not of it" leaves two cases open. (a) Choosing "All projects" (`''`). (b) A `goalId` with no option, whose Project the bar cannot know.                                                          | Fix (plan): the matrix states both cases. The reading closest to C3.4: "All projects" keeps `goalId`, and a `goalId` with no option counts as "not of" a chosen Project.       |
| F9  | non-blocking | Testability | AC-1 "other parameters are kept"; AC-7e  | `contributionListHref(locale, filters)` builds the URL from the parsed filters. The next change therefore removes a malformed or unknown param from the URL, while AC-1 says the other parameters are kept. Read literally, the two disagree. | Fix (plan): "kept" means the other parsed filters. Add a test row showing that a malformed value leaves the URL on the next change.                                            |
| F10 | non-blocking | UI states   | UI states "Projects or Goals unreadable" | If the options read fails while the URL holds a valid `projectId`/`goalId`, the Select has no option for that value, so C3.3 shows "Unknown project"/"Unknown goal". That text describes a failed read as an unknown ID.                      | Fix (plan): state which text is accepted in that case and cover it with a component test. No new string unless the human asks for one.                                         |
| F11 | non-blocking | UI states   | AC-6c                                    | With today unreadable there is no bar. A URL with filters and matching rows then shows no Clear filters anywhere, so the only way back to the default view is a link outside the page.                                                        | Fix (plan): record it as accepted, as for the Add action on a failed read, or keep Project/Goal and Clear in the bar without the dates. If neither fits, ask at plan approval. |

## Checked

- Coverage: OK. Story AC-1…AC-5 → spec AC-1…AC-7; C1–C7 and every Spec-checklist item are present.
- Testability: F8, F9; each sub-AC is one observable row.
- Context: OK. Every Sources quote is met or named under Out of scope. Checked against their sources, with nothing binding missing beside them: `decisions.md` D-04-02, D-04-06, D-04-15, D-04-25; design README → EPIC-04 Range and total, Filters, Empty states.
- Faithfulness: OK. The draft (C2), `align` (R15), "Unknown …" and the Select/DatePicker extensions (C3, C4) are traced; the no-bar state (AC-6c) is derived and stated.
- Boundaries: OK. The order check is only a mirror; feature imports go through `index.ts`/`server.ts`; the focus code moves to `src/lib/utils`, `src/hooks` and `components/ui` (D-04-15, §8); BFF errors follow pattern 07; the `bff` schema is untouched. `requireTodayWeek` lives in `goals` so that it shares the React-cached `getToday` with `requireToday`. That is the `requireContributionForm` precedent, and it is accepted.
- Security: OK. A GET with no session or cookie effect: `session_*` → `401 { code }` → `/api/session/clear`. Only parsed fields are forwarded, no token reaches the client, and nothing is logged.
- Contract: OK. Every param, `date_range_order` under both fields and the empty page for a mismatched ID are in the US-04-05-api spec. The order check iterates `dateRangeVectors`, format cases use `deadlineVectors`, and the UUID check has no set (F6).
- Design (web): OK, with F10 and F11. The grid and widths match `contributions.js` `listPage` (lines 255–262). All mockup states are covered, there is no shell change, and every new key has `en` and `uk`. `errors.date_range_order` is new; the `en` messages have no such key yet.
- Conventions: OK. Nothing new project-wide. The four cited Next docs exist under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`.
- Size and quality: OK. The story is large but stays in one layer and one feature, plus the shared moves that D-04-15 and C4 require.
- Risk: OK (`normal`).
