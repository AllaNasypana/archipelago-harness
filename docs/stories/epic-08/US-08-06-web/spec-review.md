---
artifact_type: specification_review
story: US-08-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T18:13:31Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
verdict: PASS
---

## Verdict

PASS — the four blocking findings of version 1 are resolved and their fixes broke nothing beside them.
Four non-blocking findings stay open; F5 and F7 ask the owner for a confirmation.

## Findings of version 1, resolved

| # | Was | Resolved by |
| --- | --- | --- |
| F1 | blocking | resolved: a `session_*` answer to the read after `stale_write` has one outcome, the clear redirect, in both save tables, in BFF and data, and in the Session row |
| F2 | blocking | resolved: AC-6 states which text is lost when the tab closes, and its cause (one save at a time, C1); Leaving separates a hidden document from a closed one |
| F3 | blocking | resolved: one limit of 5 s covers save, read and follow-up together; `pagehide` ends the wait; what the user sees is stated; the Log out row has a save that never ends |
| F4 | blocking | resolved: the row "AC-2: kept as typed (R9)", and the save whose page was left in the Session row |
| F6 | non-blocking | resolved: Leaving, "A new document", says when the text appears and what an earlier edit leads to |
| F8 | non-blocking | resolved: the bullet stands on its own |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Faithfulness | Save states, "equals any save sent with this base version" | The spec took option (a): after a match with an earlier save whose answer was lost, the refused text is sent again without an action. C4 speaks only of the answers sent **last**, and ADR-012 → Web says that a `stale_write` never auto-retries. Nothing is overwritten and it serves the purpose of Q4, but Open points → "For the owner" does not name it | Owner confirms (a), recommended, or chooses (b): take the new `version`, show Save Failed, and let only Retry or a new change send the text |
| F7 | non-blocking | Design | Accessibility, exception to §9a | C7 decided the focus on the section heading after a successful Retry. The spec extends it to every way Retry goes (Locked, waiting text) and now says so. It is consistent, but wider than the decision | Owner confirms the extension |
| F9 | non-blocking | Testability | Save states, last row of the event table | "a read … fails: nothing" does not except `session_*`, while BFF and data has every such read replace the page. Both can hold (the save state does not change, the page goes), so no behaviour is open. Missed by the first review | "fails otherwise", as in the read table, at the next revision |
| F10 | non-blocking | Tests | Route, `status` `null` | "Not shown on a first load" when the review failed has no Tests row; the re-reads row covers only a section already on the page. Missed by the first review | PLANNING adds the case to an existing component row: no section and no answers request beside the Load error |

For the owner, already in Open points: the text AC-6 lets be lost, and the 5 s that Log out may wait
with nothing new on the screen.

## Checked

- **Coverage:** OK. Story AC-1…AC-5, C1–C7 and every Spec-checklist item are present; leaving and the
  finalized week are split out as AC-6 and AC-7.
- **Testability:** OK; F9.
- **Tests:** OK; F10. The new limits have their cases: a save that never ends for the opening and for
  Log out, `pagehide` during the wait, no redirect while signing out.
- **Context:** OK. BR-031, FR-042, FR-050, ADR-012 → Web and ADR-016 §6 were opened at the source: the
  quotes match. FR-004 (Log out) is not in the packet; it was opened because v2 delays the sign-out. It
  asks for the session to be revoked, other tabs to lose access and the Login notice, and sets no time, so
  the bounded wait meets it and it is no gap.
- **Faithfulness:** F5, F7. The reload offer of FR-042 and D31 is Out of scope for US-08-07-web, as the
  backlog has it.
- **Boundaries:** OK. Rules stay in NestJS, Zod only mirrors, the adapters are in `lib/api`, `auth` does
  not import `reflections`, and `running-saves.ts` has two features as users (§8).
- **Security:** OK. `withSameOrigin` on the `PUT`, no session end on the `GET`, `no-store`, no answer
  text in logs, errors or URLs. The sign-out is sent after 5 s at the latest; its route does answer `204`
  without a session, as the spec says (`signOutSession`, `sign-out/route.ts`).
- **Contract:** OK. Both calls, all fields, `version` 0–2147483647 and both `409` codes exist in the api
  spec; the three answers name `reflectionAnswerVectors`.
- **Design:** OK; F7. The panels and the README correction are followed, departures are named, every new
  key has `en` and `uk`, and the reused keys exist with the stated texts.
- **Code claims:** the header profile menu is the only caller of `useLogOut`; `StateBlock` has `inline`;
  the week is keyed in `ReflectionView`, so another week unmounts the section; `onSubscribe` of query-core
  does what Open points says.
- **Ops:** not applicable.
- **Conventions:** OK. No project-wide convention is added; the §9a exception is local.
- **Size and quality:** OK. One section and one BFF route; large for a story, but not separable without
  shipping a save that loses text.
- **Risk:** `high` is right: Log out changes (`high_when`, authentication and sessions). The backlog has
  it as `high`; `story.md` still says `normal`.
