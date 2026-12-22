---
id: US-00-38-ops
epic: EPIC-00
layer: ops
title: Add Playwright browser checks to the web app
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-006]
epic_refs: [ADR-021, D-06-39]
version: 2
---

# US-00-38-ops — Add Playwright browser checks to the web app

**As** the owner **I want** the stages of a web story to run real Chromium, Firefox and WebKit
checks **so that** a layout or focus defect is found before I look at the story, not at its
acceptance.

- **AC-1** Given the web app, the api and the database started locally, when
  `pnpm --filter @archipelago/web test:browser` runs, then it runs every
  `apps/web/e2e/*.browser-spec.ts` in Chromium, Firefox and WebKit and exits 0; `pnpm test`,
  `test:int` and CI (`.github/workflows/ci.yml`) do not run them. _(ADR-021 Decision 1; D65
  "locally only, not in CI")_
- **AC-2** Given a browser check that needs a signed-in user, then one shared helper signs up a
  user created for that test through the registration page a person uses, in the test's own
  browser context, with a random password and a unique `…@example.test` email; no password, token
  or session identifier is committed, logged or written to a file (no `storageState`; trace, video
  and screenshots are off). _(ADR-021 Decision 4 "the seeded sign-in helper";
  AGENTS.md §3 rule 3, §7; NFR-004)_
- **AC-3** Given the sample check, then on the Dashboard of that user, at a 320 px viewport in
  `en` and in `uk`, it passes when `document.documentElement.scrollWidth <= clientWidth` in all
  three browsers, and it fails when that page scrolls horizontally (shown once by a local run with
  a wide element injected by the check, not committed, with the failing line recorded). _(ADR-021 Decision 2, NFR-006; D65 "the tool and one sample check")_
- **AC-4** Given a person sets up the repository, then `README.md` names `test:browser`, the
  one-time browser install, the local services it needs and that test users stay in the local
  database until `pnpm db:reset`; no browser binary is committed.
  _(ADR-021 Decision 1)_

Notes:

- **Area:** web test tooling, as ADR-021 Decision 4 places it (`US-00-<nn>-ops`): the dev
  dependency and the `test:browser` script in `apps/web/package.json`, the Playwright config,
  `apps/web/e2e/` (helper and sample check), `apps/web/.gitignore` (`test-results/`,
  `playwright-report/`), `README.md`. No file under `apps/*/src`,
  `packages/*/src`, a Prisma schema or a migration changes. The Playwright version comes from the
  lockfile the story writes (AGENTS.md §2: pinned files, no guessed versions).
- **Not done by this story (no stage may write them):** the `REVIEW` check line in
  `docs/workflow/stage-map.yaml` (Decision 4) is a `docs/workflow/` change: the owner or the
  harness makes it; until then `REVIEW` of later web stories does not run `test:browser`. The
  topic in `apps/web/docs/patterns/12-tests.md` and the `test:browser` row of the AGENTS.md §6
  table are promoted at this story's `HUMAN_ACCEPTANCE` (AGENTS.md §8, Promoting agreements).
- **Sign-in path (checked in the code):** there is no seed script; the BFF register, sign-in and
  password-reset handlers exist (`apps/web/src/app/api/auth/*`) and local mail goes to Mailpit.
  The path is the registration page, which signs the user in at once (no email verification, no
  Mailpit); the helper goes through those flows and never writes to the
  `app` or `bff` tables from `apps/web` (AGENTS.md §3 rule 4). If the spec finds it needs a
  test-only endpoint or a sign-in bypass, that is an api story (`risk: high`, sessions) to add by
  a backlog amend, and this story is `BLOCKED` until it exists.
- **Server:** the checks run against the started `pnpm dev` at `APP_ORIGIN` with
  `ignoreHTTPSErrors`; the config starts no server; `next start` is out of scope.
- **`risk: normal`:** it changes no authentication, session or cookie code; the helper only uses
  the existing sign-in. The condition above would raise it.
- **Scope (D65):** the tool and one sample check; delivered pages are not backfilled. Only stories
  started after this one is `DONE` write browser checks (Decision 2); the first is US-00-37-web.
- Foundation story (no epic owns the browser test tool), tracked in the EPIC-06 backlog (D-06-39).
