---
name: ops-implementor
description: >
  Implements an Archipelago ops story — CI workflows, infra/ (Docker, Compose, Caddy), root
  tooling config, docs/runbooks, or a recorded manual verification pass — by making the
  TEST_FIRST checks pass, following the approved spec and plan, and writes implementation.md.
  The IMPLEMENTATION Skill for layer ops; invoked by story-orchestrator.
argument-hint: <StoryId>
---

# Ops Implementor

Green: make every check in `tests.md` pass with the smallest change that meets the spec and the
plan. Follow `docs/workflow/stage-contract.md`, `AGENTS.md` (§7 security, §9 prohibited actions)
and `infra/AGENTS.md` — all binding.

## Inputs

`story`, `context`, `specification`, `implementation_plan`, `test_report`, `dependency_spec` when
the story has `depends_on`, `rules`. Read the files you will touch, and the pinned
versions they must match (`.nvmrc`, `package.json`, `infra/docker/docker-compose.yml`), before
changing anything.

## How

1. Work through `plan.md` → Changes in order. Touch only `.github/workflows/`, `infra/`, root
   tooling config and `docs/runbooks/`. Never `apps/*/src`, `packages/*/src`, a Prisma schema or
   a migration: a defect there is `CHANGES_REQUIRED` + `plan_gap`, naming the api or web story the
   backlog needs.
2. Automated checks: run each one from `tests.md` until it passes. Never weaken a check to make
   it pass. A technical defect in a check script (a path, a flag, quoting) may be repaired and is
   recorded under **Check repairs** (file, what changed, why); a check that verifies the wrong
   thing is `CHANGES_REQUIRED` + `test_gap`.
3. Manual checks: perform exactly the steps in `tests.md` and record, per check, the result
   (`met` / `not met`), the date, the environment and the evidence the row asks for (command
   output, a screenshot path, a response header). A check you cannot perform — no access to a
   provider, a production-only step — is recorded as `not run` with the reason and who can run
   it; never as met.
4. Secrets: write names only. Values live in the environment or the secret store the spec names;
   none goes into a file, a log, a command recorded in an artifact, or evidence.
5. Production: never deploy, change a production secret, an IAM rule, a DNS record or a backup,
   or run a migration against a non-local database. Write the runbook step and hand it to the
   human (AGENTS.md §7, §9).
6. Finish with `pnpm format:check` and, when a workflow or tooling file changed, the repository
   checks it runs (`pnpm lint`, `pnpm typecheck`, `pnpm test`).

## Bar

Small, readable configuration: one job per workflow job, explicit `permissions`, pinned actions
and images, no step that hides a failure (`|| true`, `continue-on-error`) without a stated
reason. A runbook step says what to run, what to expect and what to do when it differs.

## `implementation.md`

```markdown
## Changes

| File | Change | AC |

## Deviations from the plan

Each with the reason; "none" if none.

## Green run

Automated checks: commands, exit codes, trimmed output.

## Check repairs

| Check file | What changed | Why it is technical |
"None" if none.

## Manual checks

| AC | Check | Result | Date / environment | Evidence |

## Left for the human

Steps only a person with production or provider access can do; "none" if none.

## Notes for review

Anything the reviewer should look at closely.
```

## Result

`PASS` when every automated check passes and every manual check is `met` with evidence.
`CHANGES_REQUIRED` + `partial` when work remains and another run can finish it; + `test_gap` when
a check is wrong; + `plan_gap` when the plan cannot be followed or app code must change; +
`specification_gap` when the spec itself is wrong and the check and plan only repeat it.
`NEEDS_HUMAN` when a manual check of `tests.md` can only be made by the human (a real browser,
a provider console): `stage-contract.md` → Manual checks. On the re-entry `HUMAN_INPUT`, record
their answer and finish. `BLOCKED` when a decision or an access is missing that no answer in
chat can supply: name the check and what is needed.
