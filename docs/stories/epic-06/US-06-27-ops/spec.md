---
artifact_type: specification
story: US-06-27-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-22T12:48:09Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-27-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-27-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-22T12:47:33Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-27-ops — Re-run the offline row OF-2 of the Weekly Focus pass

## Summary

The keyboard runbook restates OF-2 (offline Archive Project, Restore Goal, Log out) and OF-4
(offline focus, no action) for the fix of US-00-37-web, and names their server modes. The owner runs
both rows in Chrome and Firefox, under `next dev` and `next start`. The recorded pass closes the two
OF-2 `not met` entries of US-06-16-ops, or keeps them open with a follow-up. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then OF-2 and OF-4 name both server modes
  (`next dev`, `next start`), OF-4 expects no page load on an offline focus (a page load is
  `not met`), the runbook says how to start a signed-in `next start` run (S-5), and the deferred
  check M1 of US-00-37-web maps to OF-2 and OF-4. _(D-06-26, D-06-40; C1; `infra/AGENTS.md` →
  Manual verification)_
- **AC-2** Given OF-2 and OF-4, when the owner runs them in Chrome and Firefox under each server mode
  (four runs; Safari `n/a`), then in each run:
  - offline, a focus of the window with no action loads no page;
  - offline, Archive Project, Restore Goal from a Contribution row and Log out each fail at once with
    their message, load no page, and fail the same way when pressed again;
  - after Online there is no document request and no write request, and exactly one soft refresh of
    the page; the Project is still Active, the Goal still archived and the session still signed in.

  _(D-06-26; NFR-003 cont.; ADR-016 §6; FR-004; FR-049; C1; US-00-37-web M1)_

- **AC-3** Given the results, then `implementation.md` → "Re-run (US-06-27-ops)" records them by
  exception, in words, per browser and mode, and names the kept rows: every row but OF-2 and OF-4,
  with OF-1, OF-3, RR-5 and RR-7 by name. _(C2; `infra/AGENTS.md` → Recorded pass)_
- **AC-4** Given a defect found, then it is recorded as `not met` with its owning layer and becomes a
  story by a backlog amend; it is not fixed here. _(`infra/AGENTS.md` → Manual verification)_

## Out of scope

- Re-running any other row, OF-1, OF-3, RR-5 and RR-7 included (C2); Safari (no DevTools Offline,
  runbook §4).
- App code, Playwright checks, `playwright.config.ts`; fixing a defect the pass finds (AC-4).
- Editing US-06-16-ops: its recorded results stay as they are. This story's results supersede its
  OF-2 and OF-4 lines.

Context quotes not named in an AC:

| Quote                                      | How it is met, or why not                                                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-004                                    | no session value or header value is recorded (Security)                                                                                  |
| D45                                        | the Archive dialog's impact is read before Offline (OF-2 part A)                                                                         |
| FR-004                                     | only the offline failure; an online Log out is US-00-37-web AC-5                                                                         |
| FR-049                                     | the message shows; its 10 s lifetime is not re-checked                                                                                   |
| D-05-18, D-05-19                           | the soft refresh after Online; the dialog as a hold (OF-2 part A)                                                                        |
| ADR-021 Decision 3, D-06-39                | Playwright covers Restore, Log out and reconnect under `next dev` only; this pass covers real browsers, `next start` and Archive Project |
| epic review F1, dev mode                   | the `next start` runs                                                                                                                    |
| US-00-36-web AC-4; Pre-existing            | OF-2; OF-4, where US-00-37-web AC-4 supersedes "a full page load may happen"                                                             |
| US-00-36-web AC-1 to AC-3, R7              | kept: OF-1, OF-3                                                                                                                         |
| US-00-35-web and the EPIC-06 deferred rows | run by US-06-16-ops, results kept (R1)                                                                                                   |

## Design — ops

### Scope

Only `docs/runbooks/keyboard-verification.md` and this story's `implementation.md` change. Local
environment only.

| Runbook place      | Edit                                                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header, Rules list | add NFR-003, FR-004, D-06-26, D-06-40                                                                                                                                                                                  |
| Header, story text | add "US-06-27-ops re-runs OF-2 and OF-4 after US-00-37-web, under `next dev` and `next start`"                                                                                                                         |
| §1                 | new paragraph "Scope of the US-06-27-ops pass" after the US-06-16-ops one (below)                                                                                                                                      |
| §1 "If it differs" | add S-5 to the failed-setup list: a failed S-5 makes only the `next start` runs of OF-2 and OF-4 `not run`                                                                                                             |
| §2                 | new row S-5 (Verification → Setup row)                                                                                                                                                                                 |
| §4 Offline bullet  | "OF-1 to OF-3" becomes "OF-1 to OF-4"; "online again after the row" gets the exception that OF-4 goes on into OF-2 (B) still Offline; add the panel settings and the counting rule (Verification → Offline convention) |
| §5 OF              | OF-2 and OF-4 restated (Verification → Rows); OF-1 and OF-3 word for word                                                                                                                                              |
| §5                 | new table "Re-run (US-06-27-ops)" after the US-06-16-ops one                                                                                                                                                           |
| §5 Deferred rows   | new line for US-00-37-web M1; the closing sentence also names US-06-28-web as having none                                                                                                                              |
| §6 item 2          | a US-06-27-ops paragraph after the US-06-16-ops one, saying what Results says                                                                                                                                          |

§1 paragraph, in the style of the earlier ones: the pass re-runs OF-2 and OF-4, restated after
US-00-37-web, in Chrome and Firefox under `next dev` and `next start` (table "Re-run
(US-06-27-ops)"); Safari-on and Safari-default are `n/a` (§4 Offline). Every other row and run keeps
its recorded result, named in the results: US-06-16-ops and the earlier results the paragraphs above
name. The smoke list is unchanged.

### Steps

1. IMPLEMENTATION makes the runbook edits, writes the empty results template into
   `implementation.md` with the rows `not met`, and returns `NEEDS_HUMAN` listing the observations
   of Results.
2. Owner: S-2, S-4, then S-5, which builds first and leaves both servers running. Data: Delta Active
   (P-3), or another Active Project if Delta cannot be used (record which), G-Archived archived with its Contribution in week W2 (P-9).
3. Owner, one run at a time, in this order: Chrome `next dev`, Chrome `next start`, Firefox
   `next dev`, Firefox `next start`. Signing in to the same account in the other browser ends the
   first session (runbook §3), so a browser is finished before the next one starts. Per run: sign in
   if asked, OF-2 part A, OF-4, OF-2 part B.
4. The owner reports in words. IMPLEMENTATION records it under "Owner attestation" (`HUMAN_INPUT`).

### Configuration

| Name                        | Value and place                                          |
| --------------------------- | -------------------------------------------------------- |
| `APP_ORIGIN` (`next dev`)   | unchanged, in `apps/web/.env`                            |
| `APP_ORIGIN` (`next start`) | `http://localhost:3100`, on the command line of S-5 only |

`APP_ORIGIN` must equal the opened origin: `withSameOrigin` (`lib/auth/same-origin.ts`) answers 403
to a write from another one. A variable of the shell wins over `.env`
(`next/dist/docs/01-app/02-guides/environment-variables.md` → Environment Variable Load Order), so no
file is edited. The other keys come from `apps/web/.env`.

### Failure

| Case                                       | What to do                                                                                                                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A row differs                              | `not met`; go on with the next row (AC-4)                                                                                                                                                |
| S-5 fails                                  | the `next start` runs are `not run`, with the reason; the `next dev` runs go on                                                                                                          |
| Sign-in on port 3100 fails                 | clear the site data of `localhost`, sign in once more; if it fails again, S-5 failed                                                                                                     |
| A page load while offline, after an action | `not met`; note the row's Initiator in the Network panel, set Online, load the page again, choose Offline, click back into the page, then go on with the next action, never while Online |
| The same in OF-2 part A                    | as above, but before Offline open the Archive dialog again and wait until Archive Project is enabled (offline its impact read fails); after Offline click the dialog's text              |
| The click back itself loads the page       | OF-4 `not met`; Restore Goal and Log out cannot be reached, so they are `not met` with the same cause in that run; go on with the next run                                               |
| Archive Project goes through               | `not met`; Restore the Project used before the next run                                                                                                                                  |
| Restore Goal goes through                  | `not met`; Archive G-Archived again before the next run                                                                                                                                  |
| Log out goes through                       | `not met`; sign in again                                                                                                                                                                 |
| A run left midway                          | set Online, check the Project used and G-Archived, start the run again                                                                                                                   |

Rollback: revert the runbook edit. The pass leaves no data behind when the rows are met.

### Verification

The checklist the owner runs. Both rows keep Mark `B` and Width 1280.

#### Setup row (runbook §2)

**S-5**, Mark `B`, Width `-`, for the `next start` runs of OF-2 and OF-4:

- Action: `pnpm db:up`; on commit `40e11f8` or later, `pnpm --filter @archipelago/web build`; start
  `pnpm dev` (S-1; it also runs the api); in a second terminal, in `apps/web`, run
  `APP_ORIGIN=http://localhost:3100 pnpm exec next start -p 3100`; open `http://localhost:3100` and
  sign in with email and password (the Google redirect belongs to the dev origin).
- Expected: the build passes; the Dashboard shows on port 3100, signed in. Otherwise the
  `next start` runs are `not run`, with the reason.

#### Offline convention (runbook §4, for OF-2 and OF-4)

- DevTools open on Network before Offline, filter "All" (Fetch/XHR hides document requests),
  Preserve log on (Firefox: Persist Logs).
- "Click back into the page" means: after choosing Offline in DevTools, click an empty part of the
  page, so that the window gets the focus. Switching to another window and back is not enough.
- "Soft refresh" means: a `GET` of the page's own path whose query contains `_rsc=`, alone or after
  other parameters (Contributions in week W2: `?from=…&to=…&_rsc=…`). Search the panel for `_rsc=`,
  not `?_rsc=`.
- "Count after Online": first note any document request of the offline part, then clear the panel,
  choose Online, do not click into the page, wait 10 s and read the panel:

| Request                          | Expected                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| document request of the page     | none                                                                                                |
| `POST`, `PUT`, `PATCH`, `DELETE` | none; under `next dev` `POST /__nextjs_*` is the dev overlay and does not count                     |
| soft refresh (as defined above)  | exactly one; a request with the header `next-router-prefetch` is a link prefetch and does not count |
| any other `GET`                  | allowed                                                                                             |

Zero, two or more soft refreshes are `not met`, layer `web`, with the number seen.

#### Rows (runbook §5 OF)

- **OF-4**
  - Action: "Chrome, Firefox; `next dev` (S-1) and `next start` (S-5): Contributions, week W2, no
    dialog or changed form open; Offline; click back into the page; wait 5 s".
  - Expected: "no page load: the page stays as it was, with no document request (US-00-37-web AC-4);
    a page load is `not met`, layer `web`".
- **OF-2**
  - Action: "Chrome, Firefox; `next dev` (S-1) and `next start` (S-5).
    (A) Project Details of Delta (or another Active Project; record which): open the Archive dialog, wait until Archive Project is enabled;
    Offline; click the dialog's text; Archive Project, twice; Cancel; count after Online.
    (B) Contributions, week W2, straight after OF-4 and still Offline: Restore Goal on G-Archived's
    row (P-9); close the toast; Restore Goal again; close the toast; Log out; close the toast;
    Log out again; count after Online. Then reload the page and open the Project of (A)".
  - Expected:
    - (A) each press fails at once: the dialog stays open with "Couldn't archive the project. Try
      again."; Cancel closes it; no page load, also after Cancel;
    - (B) each press fails at once with the toast "Something went wrong. Please try again."; the
      page stays, with no document request; the second press fails the same way with a new toast;
    - after Online, in (A) and in (B): the count as §4 says;
    - after the reload: the row still shows "Goal archived", the user is still signed in, and the
      Project of (A) is still Active.

Notes for the runbook writer:

- Parts A and B are separate offline windows, because following a link offline is itself a page load.
- Delta has no Goals, so its dialog shows no goals line. The enabled Archive Project button is the
  sign that the impact was read (`archive-project-dialog.tsx`, `isReady`).
- The dialog holds the refresh (D-05-19). Cancel while still Offline ends the hold with no
  connection, and the refresh must wait for Online (US-00-37-web AC-4).
- An empty panel before the first press is not needed: failed offline `POST` rows are expected, and
  the panel is cleared before Online.

#### Re-run table (runbook §5 "Re-run (US-06-27-ops)")

Lead line: "OF-2 and OF-4 are restated after US-00-37-web (D-06-40). A run not in the table keeps its
earlier result."

| Rows       | Chrome, `next dev` | Chrome, `next start` | Firefox, `next dev` | Firefox, `next start` | Safari-on, Safari-default |
| ---------- | ------------------ | -------------------- | ------------------- | --------------------- | ------------------------- |
| OF-2, OF-4 | run                | run                  | run                 | run                   | `n/a`                     |

`n/a` reason: Safari has no DevTools Offline (§4).

#### Mapping of the deferred checks (runbook "Deferred rows")

| Source                                   | Rows        |
| ---------------------------------------- | ----------- |
| US-00-37-web M1 (AC-1, AC-2, AC-3, AC-6) | OF-2 part B |
| US-00-37-web M1, its OF-4 sentence       | OF-4        |

US-06-28-web defers no check (R2).

#### Results (`implementation.md` → "Re-run (US-06-27-ops)", in words)

1. Header: check date; role `owner`; exact Chrome and Firefox versions; the build commit
   (`40e11f8` or later) of both modes.
2. One line per run (browser and mode), each with these observations:

| Group                   | What to report                                                                    |
| ----------------------- | --------------------------------------------------------------------------------- |
| OF-4                    | what the page did after the click; document request yes / no                      |
| OF-2 A, Archive Project | the message; page kept yes / no; what the second press did; what Cancel did       |
| OF-2 B, Restore Goal    | the message; page kept yes / no; what the second press did                        |
| OF-2 B, Log out         | the message; page kept yes / no; what the second press did                        |
| After Online, A and B   | document requests, writes and soft refreshes (§4): the number of each             |
| After the reload        | the badge of G-Archived's row; signed in yes / no; the Project used and its state |

3. Closing rule, per action: the OF-2 entry of US-06-16-ops for Restore Goal, and the one for Log out,
   is closed when in all four runs that action failed in place, could be pressed again, and left no
   write and no document request after Online. A run that failed or is `not run` keeps it open. A
   wrong soft refresh count or an Archive Project failure is an `X-<n>` entry of its own.
4. Not met list (ID `X-<n>`, row, browser, mode, page and width, one-line defect, owning layer) and
   Not run list (reason, who can run it).
5. Kept results:

| Rows                                            | Recorded by                                           |
| ----------------------------------------------- | ----------------------------------------------------- |
| OF-1, OF-3                                      | US-06-16-ops, 2026-12-21, build `881c645`             |
| RR-5, RR-7 (`cross-tab-reread-verification.md`) | US-05-20-ops, 2026-12-15, build `7d58358`             |
| every other row and run                         | US-06-16-ops and the earlier results runbook §1 names |

A line without an observation is not evidence, and a bare "met" fails (`infra/AGENTS.md` → Recorded
pass). A line that only confirms the expected text is marked owner-confirmed.

#### Per AC

| AC   | Proof                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | the runbook diff: every Scope line is there, OF-1 and OF-3 unchanged; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` passes |
| AC-2 | the four run lines of Results                                                                                                                    |
| AC-3 | the "Re-run (US-06-27-ops)" section with its header, lines and kept results                                                                      |
| AC-4 | each `not met` is on the Not met list with its layer; `git diff --stat` shows no file under `apps/` or `packages/`                               |

### Security

No permission, secret or production action. The results hold no screenshot, credential, email,
cookie, header value, hostname or UUID (runbook §1; NFR-004; root §7); a path with an ID is written
as "Project Details" or "Contributions". Nothing here needs the separate review of root §7 or §9.

## Open points

- Story AC-3 speaks of results "US-06-16-ops recorded", RR-5 and RR-7 among them. US-05-20-ops
  recorded those two, and Results names it.
- The count of exactly one soft refresh under `next start` has not been seen before: the Playwright
  checks run under `next dev` only. If it differs, the pass records the number and the row is `not met`.
- Promotion at `HUMAN_ACCEPTANCE`: none expected; the `next start` step and the counting rule live in
  the runbook.

## Feedback addressed

- **F1:** "Soft refresh" is defined once in Verification → Offline convention: a `GET` of the page's
  own path whose query contains `_rsc=`, alone or after other parameters. The count table, the line
  under it, Results, the closing rule and Open points use that term. The prefetch exclusion stays.
- **F2:** Failure has a row for OF-2 part A: the dialog is opened again and Archive Project enabled
  before Offline.
- **F3, F4** (non-blocking): not changed; F3 is the owner's choice at approval.
