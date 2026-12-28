---
artifact_type: test_report
story: US-08-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T09:59:29Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-10-web — Tests

Paths under `apps/web/`; `…/reflections` = `src/features/reflections`, component specs are flat in
`…/reflections/components/reflection-view/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1,2,5,6 | `utils/finalize-outcome.spec.ts` | Outcome table, 19 rows (precedence, changed review/answers, latched refused, edit) | unit |
| AC-2,3,5,6 | `utils/finalize-state.spec.ts` | retrying; unchecked; retry only for `error` (+ inputs added to `stateOf`) | unit, update |
| AC-1 | `requests/post-finalize-week.spec.ts` | 409 by its code; the `409 week_review_changed` row left the `failed` table | unit, update |
| AC-1 | `finalize-outcome.spec.tsx` | after the dialog (en, uk); versions unchanged; new confirmation; view, filter, plan version | component |
| AC-2 | same | `500`, network error (en, uk) | component |
| AC-3 | same | same request once; busy after 204 / failure; ends success, refused, failed; 204 offline / review unread | component |
| AC-4 | same | retry finds the week finalized (failed, refused) | component |
| AC-6 | same | edit; change elsewhere (new review; new answers only) | component |
| AC-4 | `finalize-recovery.spec.tsx` | waiting attempt meets finalized (reconnect, Try again; failed read); background re-read fails; finalized elsewhere; session ended; page left | component |
| AC-5 | same | offline failed / refused; connection returns ×4; review not read ×5; offline then not read | component |
| AC-6 | same | edit while offline (2) | component |
| AC-7 | same | refused; unsaved text; failed; changed review then finalized | component |
| AC-4 | `finalize-week.spec.tsx` | group "A failed finalization (AC-5)" and `expectError` removed; "found finalized" kept, now also for a 409 | component, update |
| AC-2,3 | `e2e/reflection-finalize.browser-spec.ts` | keyboard, failed call | browser, update |
| AC-1,5 | same | keyboard conflict path; real conflict; real loss of connection | browser |
| AC-1,2,5,7 | `e2e/no-horizontal-scroll.browser-spec.ts` | Finalize row and dialog (page banner for dialog error); Finalization outcomes (en, uk) | browser, update |
| — | `src/test/finalize-week-harness.tsx` | shared helpers and spec texts for the two new component files | helper, update |

## Stubs

| File | What |
| --- | --- |
| `…/reflections/utils/finalize-outcome.ts` | `finalizeOutcomeOf` with the planned signature, throws |
| `…/reflections/types.ts` | `FinalizeAttempt`, `FinalizeBannerKind`, `FinalizeOutcome` |
| `src/features/i18n/messages/en.json`, `uk.json` | the new keys `finalize.retry`, `unchecked`, `outcome.*` with the spec's texts (the browser specs locate by them). `dialog.errorTitle` / `errorText` stay until the dialog loses its error |

`FinalizeRowState`, `FinalizeWeekOutcome` and `finalizeRowStateOf` are not widened. Until they are,
`tsc` reports errors in `finalize-state.spec.ts` only (`isRetrying`, `outcome`).

## Red run

`pnpm --filter @archipelago/web exec vitest run`: exit 1, 81 failed, 14988 passed; every failure is in
the five files below.

- `post-finalize-week` (1) — `{kind:'refused'}` expected, `failed` received: reads a 409 by its code: week_review_changed only as refused.
- `finalize-outcome` (19) — stub `finalizeOutcomeOf` throws `not implemented`: all 19 rows.
- `finalize-state` (3) — `retrying` / `unchecked` / `retry` expected, `ready` received: is retrying until the retry ends, also once confirmed or finalized; is unchecked while the week was not checked, after the states of the save; offers a retry for the outcome error only (AC-2, AC-6).
- `finalize-outcome.spec.tsx` (6) — dialog expected gone, still open with its error: closes the dialog onto the new review under the conflict banner in en; closes the dialog onto the new review under the conflict banner in uk; offers Retry Finalization in en after a 500; offers Retry Finalization in en after a network error; offers Retry Finalization in uk after a 500; offers Retry Finalization in uk after a network error.
- `finalize-outcome.spec.tsx` (16) — page banner expected with its texts; only the dialog alert: shows the conflict also when no version has changed; keeps the banner until a new confirmation, which sends the new versions; keeps the view, the filter and the plan version of the review; sends the first request once more, without a dialog, for two presses; stays busy with read-only answers until the re-read after a 204 ends; stays busy with read-only answers until the re-read after a failure ends; ends on the finalized page after a success; ends on the conflict after a refusal; shows a new banner and Retry again after another failure; shows no banner and no row after a 204 offline; shows no banner and no row after a 204 with the review not read; is shown as finalized after a failed call, without a banner; is shown as finalized after a refused call, without a banner; ends at an edit, and Finalize Week sends the saved version; turns into the conflict at a re-read with a new review, the focus kept; turns into the conflict at a re-read with new answers only, the focus kept.
- `finalize-recovery.spec.tsx` (5) — held answer text expected gone, shown: by reconnect, after a failed call; by reconnect, after a refused call; by Try again, after a failed call; by Try again, after a refused call; shows the load error, then the stored answers, when that read fails.
- `finalize-recovery.spec.tsx` (23) — page banner expected with its texts; only the dialog alert: says in en that it could not check, from the dialog; says in en that it could not check, from Retry; says in uk that it could not check, from the dialog; says in uk that it could not check, from Retry; says in en after a refusal that the data changed; says in uk after a refusal that the data changed; keeps the banner until the re-read after the return brings a finalized week; keeps the banner until the re-read after the return brings a pending week; keeps the banner until the re-read after the return brings a changed week; keeps the banner until the re-read after the return brings a review not read; keeps the banner at an edit, the row with the line of the save; offers Finalize Week, with no banner, once an edit is saved and read; has the conflict banner and no answer held after a refusal; keeps the answers held and offers a retry after a failure; treats a failure with a changed review as a refusal, also once finalized; hides the changed banner with an unread review and brings it back; hides the failed banner with an unread review and brings it back; drops the changed banner when the week is finalized elsewhere; drops the failed banner when the week is finalized elsewhere; leaves once, with no banner, when the call of a retry finds the session ended; leaves once, with no banner, when the re-read of a retry finds the session ended; forgets the outcome when the page is left; neither refreshes nor moves the focus when left during a retry.
- `finalize-recovery.spec.tsx` (7) — no alert expected, the dialog error is there: says nothing after a failed call until Try again reads it (0); says nothing after a failed call until Try again reads it (1); says nothing after a failed call until Try again reads it (2); says nothing after a refused call until Try again reads it (3); says nothing after a refused call until Try again reads it (4); does not bring the offline banner back after a load error, failed call; does not bring the offline banner back after a load error, refused call.
- `finalize-recovery.spec.tsx` (1) — dialog expected gone, still open with its error: keeps unsaved text and its save state.

Component tests that fail at the banner stop there (also inside `startFailed`): their later
assertions have not run yet.

`caffeinate -d -u pnpm exec playwright test reflection-finalize` (in `apps/web`): exit 1, 12 failed
(4 tests × 3 browsers), 6 passed (success path, read-only flow). All 12 stop at "dialog expected
hidden, visible": failed-call keyboard, refused keyboard, real conflict, loss of connection.

`… playwright test no-horizontal-scroll -g "Finalize row and dialog|Finalization outcomes"`: exit 1,
12 failed (2 tests × en, uk × 3 browsers): "Finalize row and dialog" at "dialog expected hidden";
"Finalization outcomes" at the conflict banner, not found. Browser steps after these lines have not run.

`node scripts/pattern-check.mjs --gate`: nothing found. `lint`: no warning in a story file.

## Green on arrival

Delivered behaviour that stays, not new tests: in `finalize-week.spec.tsx`, "shows the finalized page and no
banner" after a 500 and a 409 from the dialog (the dialog half of the AC-4 cases).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `e2e/no-horizontal-scroll.browser-spec.ts` | `e7d07b7d3a52ec54c53e00b2f0e4bb4d8a89b70c82b6f2d3aa47e83dde85ca3d` |
| `e2e/reflection-finalize.browser-spec.ts` | `e44f2903161d674bac627d9cafbaae50e5dfda5035b205a304553e1ed6546a4e` |
| `…/reflection-view/finalize-week.spec.tsx` | `59873a256c4bd410fa071d27ab92f213245600cd3b8538d3d441e6ac5fde7f12` |
| `…/reflections/requests/post-finalize-week.spec.ts` | `3b30720f6e1fdce8bf2916dc7b791c6b1d8832ab007734676b987c6fecf4a17d` |
| `…/reflections/utils/finalize-state.spec.ts` | `656b2ac594c246f4d36217f2ab28aba071534ca55f944ff98a2e482ab9cb184d` |
| `src/test/finalize-week-harness.tsx` | `3928f35c0fbe4f1349c5a2fe4554ed86aeda8a9b3678a6188550764cda32200b` |
| `…/reflection-view/finalize-outcome.spec.tsx` | `2bd2018e90a892923fa9480ba804cb34c9f67e5f0241a0e9e478ee3cf7c40f8f` |
| `…/reflection-view/finalize-recovery.spec.tsx` | `188b189413897019474ed813702af55f9e34bfb944e74f499deeeaa90b6a423f` |
| `…/reflections/utils/finalize-outcome.spec.ts` | `0dc5af73e7b4365bf2f6340b559fbce0b5328e22c2033edf91b2009540a28a85` |
