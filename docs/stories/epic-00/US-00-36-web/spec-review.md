---
artifact_type: specification_review
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:17:18Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-36-web — Specification review

## Verdict

PASS — every story AC, C1, C2 and Spec-checklist item is in the spec. The claims about the
code hold where I checked them. The four non-blocking findings are judgement calls for the
owner.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Tests | Tests → "AC-1, AC-2, AC-3: page form" | The `use-plan-form` row proves Submit is usable again (a second PUT) and `isSaving` false. It does not call `handleCancel` → `onCancel` (AC-1 "Cancel usable", AC-2 "Cancel without a question") for the page form. Only the dialog-form row observes Cancel and the guard. `handleCancel` depends only on `isSaving`, so the gap is small. | Option: add "`handleCancel` calls `onCancel`" to the page-form row. Otherwise the shared dialog-form row stands for it. |
| F2 | non-blocking | Coverage | AC list / Out of scope | Context R7 lists automatic mutations: `use-verify-email` on page open and `use-unverified-banner` dismiss. Offline, these now end at once in `'server_error'` / `'failed'`. Before this change they paused and were sent later. The spec does not say this change is intended, and the verification pass might report it as a regression. | Add one line, under Design → Mechanism or the manual row, saying that automatic mutations inherit the default (R7). |
| F3 | non-blocking | Size and quality | Design → "Offline failure without a page re-read" | Four hooks repeat the same inline check: `unexpected` && `!navigator.onLine`. The spec rejects a helper because `getOnline` belongs to the page-reread listener (§8). The other option is one `lib/utils` helper, since four callers already need the check (AGENTS.md "one home"). | Owner's choice: inline (as specified) or a shared helper in `lib/utils`. |
| F4 | non-blocking | Faithfulness | Summary, AC-2, AC-4 ("owner option (a)") | The owner's choice to skip `router.refresh()` while offline appears only as a spec `feedback` entry with the comment "a". The text of option (a) went with spec v1, and the choice is not in `clarification.md` or `decisions.md`. Design states the rule, but later stories cannot trace it to a decision. | At HUMAN_SPEC_APPROVAL or HUMAN_ACCEPTANCE, record the choice as an epic decision (or with the planned §13 promotion). |

## Checked

- **Coverage:** OK. AC-1…AC-5 match the story and include C1. C2's four representatives plus Update Progress, the goal and restore hooks are each in Tests. Every Spec-checklist item is present: mechanism, request audit, per-AC failure, "no write request", C2 test level, the deferred manual row and the promotion. See F2.
- **Testability:** OK. Each AC is observable through the hook state, `refresh` not called and the count of non-GET `fetch` calls. Online behaviour (AC-5) has its own rows.
- **Tests:** OK, see F1. The four existing tests the spec keeps exist with those names: `use-project-state.spec.tsx:210`, `use-goal-state.spec.tsx:409`, `use-restore-contribution-state.spec.tsx:247` and `use-update-progress-form.spec.tsx:298`. The `navigator.onLine` stubbing matches `network-online.spec.ts`.
- **Context:** OK. I checked these quotes against their sources: D-06-26 (`epic-06/decisions.md:352`), ADR-016 §6 (`:87`), NFR-003 with its D30 continuation (BRD `:700`) and D-03-42 (`epic-03/decisions.md:674`). They match, and none of the next-door sections (D-06-25, ADR-016 Consequences) binds the story.
- **Faithfulness:** OK. The re-read skip comes from the owner's re-entry answer, and AC-2 (values kept) needs it. See F4.
- **Boundaries:** OK. No BFF, `lib/api`, session or schema change. The `window` read sits in a hook's handler (§13), and the requests keep the §7 failure values.
- **Security:** OK. No cookie, token, CSRF or log change. `risk: normal` holds.
- **Contract:** OK, no api call changes. The request audit holds: all 22 non-GET `requests/*.ts` files have a `catch`.
- **Design (web):** OK. No string, state or mockup, and the existing failure UIs are named per representative.
- **Conventions:** OK. No new project-wide convention. The two pattern lines go to promotion.
- **Size and quality:** OK, see F3.
- **Risk:** OK. `normal` in both the story and the spec.
- **Code claims:** I checked these in the code:
  - `retryer.ts` `canFetch`/`canStart`/`canContinue` and `mutation.ts:334`, `isPaused = !retryer.canStart()`.
  - `mutationCache.ts:360` resumes only paused mutations.
  - `queryClient.ts` `refetchQueries` resolves paused fetches at once.
  - Next 16.4.5 `fetch-server-response.js`: a rejected fetch falls back to browser navigation unless `__NEXT_USE_OFFLINE` is set. `next.config.ts` has no `useOffline`.
  - The only mutation hooks that call `router.refresh()` after a failed call are `use-project-state`, `use-goal-state`, `use-restore-contribution-state` and `use-update-progress-form` (through `reread('settle')`). The other callers run only on a server answer or on success.
  - Both cited Next docs exist.
