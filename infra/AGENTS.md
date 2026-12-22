# AGENTS.md — ops (`infra/`, CI, runbooks)

Rules for `ops` stories: `.github/workflows/`, `infra/`, root tooling configuration,
`docs/runbooks/` and recorded manual verification. The root [`AGENTS.md`](../AGENTS.md) applies as
well and wins on conflict. A convention an ops story settles is promoted here at its
`HUMAN_ACCEPTANCE`.

## Scope

- An ops story never changes application code (`apps/*/src`, `packages/*/src`), a Prisma schema or
  a migration. What it needs from an app (a health endpoint, a configuration key) is an `api` or
  `web` story it depends on.
- Local development runs on `infra/docker/docker-compose.yml` (PostgreSQL + Mailpit). Production
  is a single VPS with Docker Compose + Caddy (root §2); anything else needs an ADR (root §3.1,
  §9).
- `infra/terraform/` stays absent until an infrastructure ADR is accepted.

## Rules

- **Versions** come from pinned repository files (`.nvmrc`, `package.json`, the Compose file).
  CI and production use the same PostgreSQL major version, schemas (`app`, `bff`) and roles as
  local development (`infra/docker/initdb`).
- **Secrets:** names only in files, logs, artifacts and evidence; values live in the environment
  or the secret store. `.env.example` files hold placeholders. A new key is added to the
  `.env.example` of the app that reads it, in that app's story.
- **CI workflows:** explicit least-privilege `permissions`; third-party actions pinned to a
  version; no step hides a failure without a stated reason; a job that needs a database starts its
  own service and never reaches a shared or production one.
- **Production actions** — a deploy, a production secret, IAM, DNS, a backup, a migration against
  a non-local database — are never performed by an agent. The story writes the runbook step; a
  human performs it after the review root §7 requires.
- **Network boundary:** only the reverse proxy is public. The NestJS API and PostgreSQL are never
  exposed; the web application is reachable only through the proxy (root §3.5; the client-IP rule
  of D-01-16 depends on exactly one trusted proxy in front of the BFF).
- **Logs:** nothing in root §7's never-log list reaches a proxy, CI or container log; this
  includes query strings that carry tokens or OAuth codes.

## Runbooks

- One file per procedure under `docs/runbooks/`, in English, kebab-case.
- Every step states the command or action, the expected result and what to do when it differs.
  A checklist item states how to verify it.
- A runbook never contains a secret, a real hostname the repository does not already publish, or
  personal data.

## Manual verification

- A check that cannot be automated is written before the work (`tests.md`; for a recorded pass,
  a `track: manual` story, `spec.md` → Verification): exact steps, the environment, and the
  evidence to capture.
- An api or web story does not run its manual checks: it lists them under `tests.md` → Deferred
  manual checks, and the epic's verification pass runs them with its own rows.
- Its result is `met`, `not met` or `not run` with the reason and who can run it. A check without
  evidence is not met.
- A failed check becomes a story of the layer that owns the defect; it is never fixed inside the
  verification story.
- **Recorded pass** (a checklist a human runs in real browsers): the runbook holds steps and
  expected results only; the implementor writes an empty results template into
  `implementation.md`, the owner runs the pass before `REVIEW` and enters the results. Results are
  recorded by exception: a header (date, role, exact browser versions), one line per checklist
  group and column with what was observed, and every `not met` / `not run` on its own line; `n/a`
  marks a row that does not apply, with the reason in the runbook. A group line without an
  observation is not evidence. A keyboard pass runs the full checklist in real Safari, once
  per epic before the epic is accepted (ADR-021, BRD D65), with "Press Tab to highlight each item
  on a webpage" on; default Safari runs the smoke rows with Option+Tab. Chromium, Firefox and
  WebKit are covered by the browser checks of the web stories.
- A keyboard pass reaches each page by keyboard (Enter on a link, or load the URL and Tab from the
  address bar); the page is never clicked before a Tab row.
- A later pass of a shared checklist re-runs every row a fix changed since the last pass and the
  rows of its new groups; the other rows keep their recorded results, named in the results.
