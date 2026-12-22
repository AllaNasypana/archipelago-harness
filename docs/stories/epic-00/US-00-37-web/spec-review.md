---
artifact_type: specification_review
story: US-00-37-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-21T23:13:29Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
verdict: PASS
---

# US-00-37-web — Spec review

## Verdict

PASS — spec v3 closes F4 as the owner asked (AC-6, stable trigger listeners, B3) and the change
leaves the ACs, Design and Tests consistent; what is left is optional.

## Earlier findings

| # | Status | Checked in v3 |
| --- | --- | --- |
| F1–F3, F6 | resolved | Resolved in v2; the v3 text around them (Offline rule call-time read, record clearing, `/__nextjs_*` exclusion, labels) is unchanged. |
| F4 | resolved | Cause → "Why no refresh after a real reconnect" matches the code: the trigger `useEffect` in `use-page-reread.ts` has no dependency array, and `useRevisionPoll` holds a `useSyncExternalStore(subscribeOnline, …)` subscribed earlier. Design → Online trigger gives both one-refresh paths (`due` via "The last hold ended", `idle` via `onTrigger`); AC-6 added, AC-3/AC-4 and B1/B2 now expect exactly one soft refresh; B3 red today; M1 updated. |
| F5 | open, non-blocking | Optional, for PLANNING; unchanged. |
| F7 | open, non-blocking | Unchanged in v3; it now applies to the new `useSyncExternalStore(subscribeOnline, …)` of `usePageReread` too: U3/U4 re-render on `online` only because the offline trigger's mark re-rendered the hook while `goOffline()` (no event) was in force. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F8 | non-blocking | Tests | Tests → soft-refresh record (B1–B3) | A soft refresh is "a `GET` with the `RSC` header whose path is the page's". A Link prefetch of the same page also carries `RSC` (plus `next-router-prefetch`); under `pnpm dev` prefetch is off, so the "exactly one" counts hold as traced, but they would not if the checks ever ran on a build. | Optional: the record excludes requests with `next-router-prefetch`, or PLANNING notes the dev-only reliance (C2). |
| F9 | non-blocking | Faithfulness | AC-5, AC-6; Open points (trailers) | AC-6 changes behaviour with a connection (a reconnect now refreshes), while D-06-40 says D-05-18/D-05-19 "with a connection" are unchanged. It restores D-05-18 (1) as written and the owner asked for it ("fix F4"), so no conflict; the trailers `Story: US-05-15-web` / `US-05-16-web` follow from it (AGENTS.md §8). | None needed; the owner confirms at HUMAN_SPEC_APPROVAL. |

## Checked

- Coverage: story AC-1…AC-4 → spec AC-1…AC-6 (map stated); C1–C3, D-06-40 and every Spec-checklist item present. OK.
- Testability: AC-6 observable (one `RSC` `GET`, no document request, 6 s). OK.
- Tests: every AC has a row; AC-6 by B3 (browser, real reconnect) and E1 (invalidation on `online`); U3 one-refresh assertion matches Design. F7, F8.
- Context: D-05-18 (1) and D-05-24 opened at source (`online` listed; 5 s poll, none offline); D-06-26, D-06-40, D-05-19 verified in v1. D-05-24 is only a timing reference, not a rule the story changes. No gap.
- Faithfulness: AC-6 rests on D-05-18 (1) and the owner's comment. F9.
- Boundaries: change stays in `components/layout/page-reread-listener` (hook role, §8) plus `e2e/` helpers; no BFF, route or api change. OK.
- Security: no handler, cookie or log change; test data via same-origin BFF `fetch` (C3). OK.
- Contract: `signUp` exists in `e2e/sign-up.ts` (types a fixed full name, to be exported); `pnpm dev` only (US-00-38-ops). OK.
- Design (web): no mockup, state or string (R1, R6). OK.
- Conventions: offline hold and "listeners added once per mount" promoted to `13-browser-navigation.md` at acceptance. OK.
- Size and quality: one hook change, two helpers, one browser spec. OK.
- Risk: `normal` matches story. OK.
