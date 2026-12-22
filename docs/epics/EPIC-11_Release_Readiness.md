# EPIC-11 — Release Readiness

**Product:** Archipelago  
**Mockups:** none — this epic adds no screen  
**Document type:** MVP release specification  
**Language:** English  
**Status:** **Proposed (2026-11-25)** — written by owner decision D27 from PRD §17 step 5, BRD NFR-005/006/010/011, BR-032 and AGENTS.md §2. It adds no product behaviour; §8 lists the owner decisions: items 4–8 answered on 2026-12-21 (BRD D68), items 1–3 open with owner and deadline. Approved at its backlog gate (`/so:epic`)  
**Dependencies:** EPIC-01…EPIC-10 delivered  
**Delivery:** last, before the first production launch. The production-infrastructure part (§3.1) has no dependency on the feature epics and may be cut earlier by amending the order

## 1. Purpose and outcome

Every feature epic proves its own behaviour. Nothing so far owns the product as a whole being ready for real users: a place to run, a way to restore it, a complete Ukrainian interface, and the cross-cutting gates the BRD sets for the first release.

Outcome: the MVP runs in production on the approved topology, can be restored from a backup, and passes the localization, accessibility, mobile, performance and security gates with recorded evidence.

### In scope

- Production infrastructure on the approved topology: a single VPS, Docker Compose, Caddy (AGENTS.md §2, D8).
- Deployment, rollback, backup and restore procedures.
- The complete Ukrainian interface and bilingual QA.
- The accessibility, 320 px, performance and security gates across all epics.
- Operational minimum: logs, health, a way to notice that the service is down.

### Out of scope

- AWS, Terraform, managed services (deferred to a future ADR, D8).
- New features, and defects found by the gates: each becomes a story of the owning layer in this epic's backlog, or of the owning epic if it is still open.
- An SLA, on-call, multi-region or zero-downtime deployment (availability is best-effort, NFR-010).
- Terms of Service and Privacy Policy *content* — the owner writes it (BRD §13); this epic publishes the real texts in place of the placeholders (REL-25), and they are a release condition (BRD D68).

## 2. Layers

Most of this epic is `ops` work (`docs/workflow/stage-map.yaml` → `story_rules.layers.ops`, rules in [`infra/AGENTS.md`](../../infra/AGENTS.md)): configuration, runbooks and recorded verification. A gate that finds a defect produces an `api` or `web` story. An agent never performs a production action; it writes the step and a human runs it (AGENTS.md §7, §9).

## 3. Requirements

### 3.1 Production infrastructure

- **REL-01 — Images.** Each application has a reproducible production image built from the repository, with versions taken from pinned files, running as a non-root user, containing no secret, development dependency or `.env` file. Production images are built on the host from the release tag; there is no image registry and no image build in CI, so no new ADR is needed (BRD D68).
- **REL-02 — Compose topology.** One production Compose definition runs the web application, the API, PostgreSQL and Caddy. Only Caddy publishes ports. The API and PostgreSQL are reachable only on the internal network; the web application only through Caddy (AGENTS.md §3.5; EPIC-10 HARD-08 item 2). Health checks use the endpoints of EPIC-10 HARD-03, and a container starts only after what it depends on is ready.
- **REL-03 — Database roles.** Production PostgreSQL has the `app` and `bff` schemas with separate roles and grants, as in `infra/docker/initdb`; neither application can read the other's schema (AGENTS.md §3.4).
- **REL-04 — TLS and proxy.** Caddy terminates TLS for the production domain, redirects HTTP to HTTPS, sets the headers assigned to it by EPIC-10 HARD-01, and writes an access log that omits query strings carrying tokens or OAuth codes (D-01-36).
- **REL-05 — Configuration and secrets.** Every key of both `.env.example` files has a production value held outside the repository; secrets are generated per environment. The runbook lists the keys, not the values.
- **REL-06 — Migrations.** `app` and `bff` migrations are applied by an explicit deploy step, each with its own role, before the new application version serves traffic. A failed migration stops the deploy. Every migration that reaches production was reviewed (AGENTS.md §7).
- **REL-07 — Deploy and rollback.** A documented procedure deploys a chosen release tag (a tagged commit of `main`, built on the host — REL-01) and rolls back to the previous image. It states what a rollback does not undo (an applied migration). There is no staging environment: the deploy and the rollback are rehearsed on the production host before launch (BRD D68).
- **REL-08 — Backup and restore.** The database is backed up daily and each backup is kept 30 days (NFR-010, A8). Backups are stored off the VPS. A restore into an empty environment is performed once — on the production host before launch, as there is no staging environment (BRD D68) — and recorded: time taken, and that both schemas and a sign-in work afterwards. The off-host storage and who can read it are an open owner decision (§8 item 3).
- **REL-09 — Operational minimum.** Structured logs of both applications (ADR-007) are retained and readable on the host with a size limit; an external check calls the public health endpoint and alerts the owner by email when it fails (BRD D68); the runbook says what to look at first for "site down", "emails not arriving" and "cannot sign in".

### 3.2 Localization (BR-032, FR-009)

- **REL-10 — Complete Ukrainian.** Every `en` key has a `uk` value; no key is missing, empty or equal to its English text unless listed as intentionally identical. An automated check fails the build otherwise.
- **REL-11 — Reviewed wording.** The Ukrainian texts of every screen and email are read in context by the product owner (BRD D68); terminology is consistent with the BRD glossary (§5) across epics.
- **REL-12 — Formats.** Dates, numbers, durations, plural forms and week ranges render correctly in both languages; nothing stored or calculated differs by language.
- **REL-13 — Bilingual QA.** The core journey of PRD §14 — register, create a Project and a Goal, add Contributions, plan a week, read the Dashboard, reflect and finalize — is completed in `en` and in `uk`, with no clipped, overflowing or untranslated text.

### 3.3 Accessibility (NFR-005)

- **REL-14.** Every page passes an automated accessibility scan with no serious or critical violation.
- **REL-15.** The core journey is completed with the keyboard alone, in the current Chrome, Safari and Firefox (NFR-005): visible focus, logical order, dialogs trap and return focus, no state conveyed by color alone.
  - Handed here by D-03-47 (with it: row CA-6 of D-04-11 and defect D-3 of D-05-12, the same miss on later forms): Ctrl+Enter in **Firefox on Windows**, which no pass has run, is checked on a create or edit form. If it submits, the known miss F-6 (Firefox on macOS) is closed as a macOS particularity with no change; if it does not, that is a breach of FR-051 and becomes a web story.
  - Handed here by D-03-13: that a mouse click shows no focus ring, which the keyboard passes do not record.
- **REL-16.** Text and controls meet the contrast the design tokens were checked for (`theme.spec.ts`), in normal and forced-colors mode.
  - Handed here by D-03-35: the text of `.badge-success` does not reach 4.5:1 on its background (the gap fixed for `.badge-warning` only); this gate closes it or the owner accepts it.
  - Handed here by D-03-13: forced colors, which the keyboard passes do not record.
- **Browser checks.** BRD D39 and the EPIC-03 decisions (D-03-13) left automated browser tests to be "considered at EPIC-11". BRD D65 replaces that: ADR-021 is Accepted (Playwright with Chromium, Firefox and WebKit). Its checks run locally, not in CI; its foundation story delivers the tool and one sample check; only stories started after it write browser checks, and delivered pages are not backfilled; `docs/runbooks/keyboard-verification.md` stays for real Safari, once per epic. For the gates of §3.3 and §3.4 this means: pages delivered before the foundation story have no browser checks of their own, so REL-15…18 are recorded passes over them (in real Safari always), and this epic's own stories follow ADR-021 like any other.

### 3.4 Mobile gate (NFR-006, D9, D33)

- **REL-17.** Login, Add Contribution, the Dashboard and Reflection are fully usable at 320 px width.
- **REL-18.** No other screen has horizontal page scroll at 320 px.

### 3.5 Performance (NFR-010)

- **REL-19.** On the production topology, with the fixed data profile of BRD D67 — 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week — p95 API latency is below 300 ms and the Dashboard's first meaningful render, measured as Largest Contentful Paint, is below 2 s.
- **REL-20.** A returning user completes Add Contribution in under 10 s.

### 3.6 Security

- **REL-21 — Review.** A security review of the whole product against AGENTS.md §3 and §7: BFF boundary and token isolation, cookie flags, CSRF, session fixation and revocation, NestJS authorization on every resource, Workspace isolation (ADR-011), `app`/`bff` separation, the never-log list.
- **REL-22 — Isolation proof.** For every resource type, a user of another Workspace gets `403` on read and write and never sees it in a list (NFR-002, ADR-011).
- **REL-23 — Dependencies.** No known high or critical vulnerability in production dependencies, or a recorded decision for each exception.
- **REL-24 — Abuse limits.** The rate limits of EPIC-01 and EPIC-10 work behind the production proxy: the client identity is the real client, not the proxy (D-01-16).
- **REL-25 — Legal pages.** `/terms` and `/privacy` show the real Terms of Service and Privacy Policy, in `en` and `uk`. The real texts are a release condition: the owner writes them and this requirement publishes them; a launch without them is not an option (BRD D68, which closes the alternative left open here; BRD §13; D-01-28).

### 3.7 Launch

- **REL-26 — Launch checklist.** One runbook lists every item above with how it was verified, the EPIC-10 authentication checklist (HARD-08), and the owner's sign-off. The launch happens only with every item `met` or explicitly accepted.

## 4. Acceptance criteria

### Infrastructure
- **REL-AC-01:** Both images build on the host from a clean checkout of the release tag, run as non-root and contain no secret or `.env` file. (Until 2026-12-21 this read "in CI"; BRD D68: no image build in CI.)
- **REL-AC-02:** With the production Compose definition running, only the proxy's ports are reachable from outside; the API and the database are not.
- **REL-AC-03:** The `app` role cannot read `bff` tables and the `bff` role cannot read `app` tables in production.
- **REL-AC-04:** HTTP redirects to HTTPS; the certificate is valid; the access log of a Google callback contains no `code` or `state`.
- **REL-AC-05:** A deploy applies pending migrations before the new version serves traffic and stops when one fails.
- **REL-AC-06:** The rollback procedure returns the previous version, as recorded from one rehearsal on the production host before launch (BRD D68).
- **REL-AC-07:** A backup taken by the daily job restores into an empty environment where a user can sign in and see their data; backups older than 30 days are gone.
- **REL-AC-08:** Stopping the API makes readiness fail and the external check alert the owner by email.

### Localization
- **REL-AC-09:** The build fails when a `uk` key is missing, empty, or equal to its `en` text without being on the list of intentionally identical keys (REL-10).
- **REL-AC-10:** The core journey is completed in `en` and in `uk` with a recorded result per step and no untranslated or clipped text.
- **REL-AC-11:** Dates, numbers and plurals are correct in both languages on every screen that shows them.

### Accessibility and mobile
- **REL-AC-12:** The automated scan reports no serious or critical violation on any page.
- **REL-AC-13:** The core journey is completed by keyboard in Chrome, Safari and Firefox, with a recorded result per step and browser.
- **REL-AC-21:** Ctrl+Enter on a create or edit form in Firefox on Windows has a recorded result: F-6 is closed, or a web story fixes the FR-051 breach (D-03-47).
- **REL-AC-22:** The text of `.badge-success` meets 4.5:1 on its background and `theme.spec.ts` asserts the pair, or the owner accepted the gap in writing (D-03-35).
- **REL-AC-23:** A recorded result states that a mouse click shows no focus ring and that the core journey is usable in forced-colors mode (D-03-13).
- **REL-AC-14:** Login, Add Contribution, the Dashboard and Reflection are fully usable at 320 px; no screen scrolls horizontally at 320 px.

### Performance and security
- **REL-AC-15:** A recorded measurement on the production topology with the data profile of REL-19 (BRD D67) shows p95 API latency below 300 ms and the Dashboard's Largest Contentful Paint below 2 s.
- **REL-AC-16:** The cross-Workspace test of every module passes in CI.
- **REL-AC-17:** The security review has a written result; every finding is fixed or accepted by the owner.
- **REL-AC-18:** The dependency audit shows no unaccepted high or critical vulnerability.
- **REL-AC-19:** Behind the production proxy, two clients on different addresses are rate-limited independently.
- **REL-AC-20:** The launch checklist is complete and signed off by the owner.
- **REL-AC-24:** `/terms` and `/privacy` show the real Terms of Service and Privacy Policy in `en` and `uk`; no placeholder text remains (BRD D68).

## 5. Security and privacy notes

- Production secrets, DNS, the VPS and the backup storage belong to the owner; no agent holds or handles their values.
- A backup contains every user's data, including Reflection text: it is encrypted at rest and access to it is limited to the owner.
- A restore rehearsal uses a production backup only in an environment with the same access restrictions, or uses synthetic data.
- Performance and QA runs use synthetic accounts, never real users' data.

## 6. Delivery notes

- **Order.** §3.1 first (it is needed to measure §3.5 and to run the gates on a production-like build), then the gates, then REL-26.
- **Risk.** Every story that touches deployment, secrets, the proxy or backups is `risk: high` (`story_rules.risk`).
- **Runbooks.** `docs/runbooks/` receives: deploy and rollback, backup and restore, incident first steps, the launch checklist. The EPIC-10 authentication runbook is linked from the launch checklist, not copied.
- **Promotion.** Conventions settled here (image layout, the deploy step, log retention) move to `infra/AGENTS.md`; AGENTS.md §2 and §6 are updated to describe what exists.
- **Findings.** A failed gate is a finding with an owner, not a reason to weaken the gate: the fix is an `api` or `web` story, re-verified by the gate.

## 7. Related work elsewhere

- Security headers, health endpoints, retention cleanup, CI test levels and the authentication runbook: EPIC-10.
- The language preference and the Account and Settings pages: EPIC-09.
- Each epic's own 320 px, `en`/`uk` and accessibility obligations stay with that epic; this epic verifies the whole.

## 8. Owner decisions

### Open — owner: the product owner

1. **Hosting.** The VPS provider and size, the production domain and DNS. Deadline: before EPIC-11 starts.
2. **SMTP provider** and sender domain (BRD §13) — needed by EPIC-10 HARD-08 item 5 and HARD-09 item 6 as well. Deadline: before EPIC-10 starts.
3. **Backup storage** off the VPS, and who can read it (REL-08, §5). Deadline: before EPIC-11 starts.

### Answered (owner, 2026-12-21, BRD D68)

4. **Alert channel** for the external health check: email to the owner → REL-09, REL-AC-08.
5. **Staging.** There is no staging environment; the deploy, restore and rollback rehearsals run on the production host before launch → REL-07, REL-08, REL-AC-06.
6. **Ukrainian review.** The product owner reads the texts → REL-11.
7. **Legal pages.** Real Terms of Service and Privacy Policy texts in `en` and `uk` are a release condition: the owner writes them, REL-25 publishes them → REL-25, REL-AC-24.
8. **Image registry.** None: production images are built on the host from the release tag, with no registry and no image build in CI, so no new ADR is needed → REL-01, REL-AC-01.

## 9. Definition of Done

- REL-AC-01…24 each have an automated check or a recorded manual result with evidence.
- The runbooks of §6 exist and were followed at least once as written.
- Every finding of the gates is fixed or accepted by the owner.
- The owner signed the launch checklist.

## Shared MVP localization release gate (approved 2026-11-09)

This epic closes the gate: both `en` and `uk` are complete and reviewed before launch (BR-032).

## Revision log

| Change | Source |
|---|---|
| 2026-11-25: created — no epic owned release readiness or the production infrastructure | BRD D27, D8, D9, D16, NFR-005/006/010/011, BR-032; PRD §17 step 5; AGENTS.md §2 |
| 2026-11-28: REL-17, REL-18, REL-AC-14: width 360 → 320 px | BRD D33 (NFR-006) |
| 2026-12-21: §8 items 4–8 answered and written into REL-01, REL-07, REL-08, REL-09, REL-11, REL-25 (REL-AC-01, 06, 08 follow; REL-AC-24 added); items 1–3 stay open with owner and deadline. REL-19 and REL-AC-15: fixed data profile, Largest Contentful Paint. REL-15 and REL-AC-13 name Chrome, Safari and Firefox. Hand-offs D-03-13, D-03-35, D-03-47 written into REL-15, REL-16 with REL-AC-21…23. Browser checks: ADR-021 Accepted replaces "considered at EPIC-11" | owner, 2026-12-21: BRD D65, D67, D68; NFR-005, NFR-010; ADR-021; epic-03 decisions D-03-13, D-03-35, D-03-47; D-04-11, D-05-12 |
| 2026-12-22: REL-AC-09 follows REL-10 (a `uk` text equal to `en`); mobile gate cites D33 | REL-10, BRD D33 |
