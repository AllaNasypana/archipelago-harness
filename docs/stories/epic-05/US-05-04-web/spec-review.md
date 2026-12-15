---
artifact_type: specification_review
story: US-05-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T16:10:03Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
---

# US-05-04-web — Specification review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) and breaks nothing around them. The
non-blocking points are left for the human.

## Previous blocking findings

| # | Status | Check |
| --- | --- | --- |
| F1 | resolved | `.split-row` (`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`) goes to `components.css`. `contribution-range-total.tsx:17`, the only other copy, switches to `p.split-row.text-sm`. The Design line now names one new class. It does not clash with `.inline-row` (`items-center gap-2`, a different set). |
| F2 | resolved | `LockBadge` (`components/ui/lock-badge/`, `children`, no directive, no i18n) becomes the one home of `badge badge-neutral whitespace-nowrap` + `Lock size-3`. `FinalizedBadge` builds on it with `common.finalized`. The three archived badges of `contribution-row-restriction.tsx` use `LockBadge` with their `list.restriction.*` label. The Out-of-scope line matches. No other caller of this class string exists: the other `badge badge-neutral` spans have no lock and no `whitespace-nowrap`. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Size and quality | Shared changes → `focus-row-link.ts` | After C1, `focusRowLink` also focuses a row header, so its name no longer says what it does. | Optional: rename it (e.g. `focusRowTarget`) along with its one importer, or keep the name and update the JSDoc as the spec plans. |
| F4 | non-blocking | Size and quality | Strings → `history.changeLabel` | "Change:" / "Зміна:" repeats `history.columns.change` with a colon added. | Optional: reuse `columns.change` with a literal `: ` in the sr-only span. |
| F5 | non-blocking | Conventions | `constants.ts` → `GOAL_PROGRESS_EVENTS_QUERY_KEY` | `['goals', 'progress-events', goalId]` departs from pattern 04 `[<feature>, 'list', …]`. The spec justifies this with R15, and `['contributions','latest']` is a precedent. | None. Note for US-05-02-web: its save must invalidate this key. |
| F6 | non-blocking | Testability | Open points → `goal-details.spec.tsx` | That spec builds `new QueryClient()` with the library defaults (retry on), so a failing stub would retry with backoff. | TEST_FIRST stubs a `200` page or passes `QUERY_DEFAULTS`. |
| F7 | non-blocking | Size and quality | Components, Shared changes, BFF and data | Some list items have wrapped lines that start at column 0 inside a code span: lines 128–129, 135–138, 150–152, 162–166, 238–244. Markdown viewers render them, but the next stage reads them less easily. | Optional: reindent them on the next edit. |

## Checked

- **Coverage:** OK. Story AC-1…5 → spec AC-1…6. C1–C5 and every Spec-checklist item are covered, including the pattern 9a promotion text for C1.
- **Testability:** OK. Every state has its own clause: loading, empty, error, Load more pending, failed and all loaded, ended session, and the 3-of-3 and 14-of-14 cases. The formatters have literal `en`/`uk` expectations.
- **Context:** OK. Every quote under Sources is met or named Out of scope: FR-049, BR-029, BR-018, and the empty-state Update Progress. These sections match the packet, and nothing next to them binds the story:
  - epic §2.2 and PRG-AC-18/19/20 (lines 56–58, 188–190), §6 correction 2 (line 243), §8 (line 271);
  - design README → EPIC-05 formats, Goal Details, Progress History and Empty history (lines 509–531);
  - epic-03 `decisions.md` D-03-44 (line 705).
- **Faithfulness:** OK. "-5%" follows C3, the polite status follows C4, and "Showing 12 of 13" with no Load more follows C2 and US-05-04-api AC-1. The null Note "—" follows mockup `progress.js` `historyTable`.
- **Boundaries:** OK.
  - The history is read only in the browser (ADR-019).
  - The BFF `GET` uses `bffErrorResponse` and changes no session (patterns 07, 11).
  - `limit` is fixed and the cursor goes through `parseListCursor` (pattern 04).
  - Pattern 08 roles hold, with flat parts in `goal-details-gate/`. `LockBadge` and `FinalizedBadge` follow the folder rule of `components/ui` and import no feature beyond `@/features/i18n`.
  - Using the client `FinalizedBadge` inside `ContributionTable`, which already renders under the client list, adds no boundary.
- **Security:** OK. The adapter is `server-only` with `getLiveAccessToken` and `no-store`, and it logs nothing. No token reaches the client. A `GET` needs no CSRF guard.
- **Contract:** OK. The fields, the `totalCount` and the error mapping match US-05-04-api and the generated `GoalProgressEventPageResponseDto`. There is no mirrored field, so no vector set is needed.
- **Design:** OK. Covered: the mockup states, the README corrections, D-03-44 over the label swap, ADR-020 over the mockup's `UTC`, the `sm`/`lg` breakpoints, the four-card order (including the fallback), and `en` + `uk` for every key.
- **Conventions:** OK. Both new formatter styles live in `features/i18n` (ADR-020). No convention is invented. The Next.js `route.md` citation exists.
- **Size and quality:** OK (F3, F4, F7). The story is one section with its states plus the shared changes the story names.
- **Risk:** OK. `normal`, the same as the story.
- **Code claims checked:**
  - `PagedListPage` / `usePagedList` have no `totalCount`.
  - `focusRowLink` finds only an `a`, and `useLoadMoreFocus` is its sole caller.
  - The only uses of `contributions.list.finalized` are `contribution-row-restriction.tsx:18` and `contribution-messages.spec.ts:63`; both are listed.
  - `ContributionRowRestriction` uses `getMessages(locale)`, and its spec renders through `renderWithI18n` (`TestProviders`), so `FinalizedBadge`'s `useI18n()` resolves.
