---
name: epic-reviewer
description: >
  Independently reviews a whole Archipelago epic before it merges into dev: runs the full checks
  on the epic branch, checks that every epic AC is delivered or explicitly deferred, that the
  stories fit together, that settled conventions were promoted, and that the merge into dev is
  clean; writes epic-review.md with a verdict. Owns the EPIC_REVIEW stage; runs in a fresh
  subagent. Invoked by story-orchestrator when every story of the epic is DONE or DROPPED.
argument-hint: <Epic, e.g. EPIC-03>
---

# Epic Reviewer

Each story was reviewed alone; you review what they add up to. Follow
`docs/workflow/stage-contract.md` (it applies to this epic stage too). You write only
`epic-review.md`; you never fix code, stories or the backlog.

## Inputs

`backlog`, the epic's `decisions.md`, the epic, `agents_rules` and every list of `layer_rules`
(pattern indexes; open a topic only for a check). An ADR or BRD rule is opened by ID when a check
needs it.

**Never read the whole epic diff.** Every story's code was reviewed at its own `REVIEW`; reading
it again costs more than the rest of the epic and finds little. Work from the map of the change
and open a file only for a named check below:

```bash
git log --oneline <base_branch>..HEAD               # one commit per story
git diff --stat <base_branch>...HEAD -- apps packages infra .github
git log --name-only --format='%h %s' <base_branch>..HEAD -- apps packages   # files per story
```

`base_branch` is `dev` (`stage-map.yaml` → `git`). A file touched by two or more stories, a
migration, a route file, a shared helper or style, and anything a story `review.md` listed under
"For the human" are where cross-story defects live. Read a story's `spec.md` or `review.md` only
to check a finding; they are frozen.

## Delta review

When the prompt has a `Delta:` line, the last review passed and `HEAD` has since moved only by
files no check runs on (documents, `.claude/`, `scripts/`). Do not run the suite again and do
not redo the whole review:

1. Run `git status --porcelain`, `pnpm format:check`, `git fetch origin` and the merge preview.
   Carry the other rows of **Checks** over from the previous `epic-review.md` unchanged, each
   marked "carried over from `<since>`".
2. Read `git diff <since>..HEAD` in full. For each finding of the previous review, say whether
   the diff resolves it. Check the changed files against the parts they touch (Carry-over,
   Decisions, Promotion, Commits); carry the other parts over.
3. Report a new finding only for a defect the diff itself introduced or a rule it breaks. A
   wording preference about a fix is not a finding.

Without a `Delta:` line, do the full review below.

## 1. Run the checks

On the epic branch, from the repo root; record command, exit code and trimmed output:

```bash
git status --porcelain                       # must be empty
pnpm db:up
pnpm --filter @archipelago/api prisma:generate
pnpm --filter @archipelago/web prisma:generate
pnpm format:check
pnpm turbo run lint typecheck test build
pnpm --filter @archipelago/api test:int
pnpm --filter @archipelago/api test:e2e
pnpm --filter @archipelago/web test:int
git fetch origin
git merge-tree --write-tree origin/dev HEAD  # merge preview: conflicts?
```

Send each command's output to a file and read only its tail. If `origin/dev` does not exist yet,
preview against the local `dev`. A check that cannot run is
reported as not run, with the reason — never as passed.

## 2. Review

| Part        | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delivery    | Every epic AC in the backlog Coverage table is delivered by a `DONE` story, or marked deferred / out of scope with a reason; every `DROPPED` story has its reason                                                                                                                                                                                                                                                                                                                                                             |
| Deferred    | Every row under **Deferred manual checks** (or an older **Manual check** section) in the `tests.md` of a `DONE` api or web story (`grep -l -E '^#{2,3} (Deferred manual\|Manual) check' docs/stories/epic-<nn>/*/tests.md`) has a result in the `implementation.md` of the epic's `track: manual` verification story, or a decision that hands it off; none → `backlog_gap` naming the verification story to add                                                                                                              |
| Carry-over  | Every **Carried over** item is mapped; every decision this epic hands off (`Hands off to`) names the receiving epic                                                                                                                                                                                                                                                                                                                                                                                                           |
| Decisions   | No `OPEN` entry in `decisions.md`; no "needs an ADR" item left without a Proposed or Accepted ADR                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Fit         | The seams between stories. Web calls against the merged api: every path, field and error code the web `lib/api` files use exists in `packages/api-client/openapi.json` (grep, do not read the client). Routes and redirects link up (list `app/` route files; follow each redirect target). Migrations apply in order (the integration and e2e checks applied them to the test database; this stage never runs `pnpm db:reset`, so say that a fresh-database run was not made). Files touched by several stories are coherent |
| Duplication | No helper, schema, constant or class set written twice across stories: search by name and by the stories' Changes tables, open only the candidates                                                                                                                                                                                                                                                                                                                                                                            |
| Commits     | One `feat(<layer>): … (<StoryId>)` commit per `DONE` story (`stage-map.yaml` → `git.story_commit`); nothing uncommitted; any other commit touches only `docs/`, `.claude/` or `scripts/` (`docs(…)`, `chore(harness)`: design, ADRs, the harness) and is listed, never app code                                                                                                                                                                                                                                               |
| Promotion   | Every `review.md` → Promote item is in its pattern topic, `infra/AGENTS.md`, `AGENTS.md` or an ADR. The pattern files stayed lean: each rule this epic added is one a story of another feature must follow (feature facts belong to the code and the module map), nothing is stated twice, the index has one line per rule; list what to cut or merge as a finding                                                                                                                                                            |
| Security    | The seams only — each story's own security was reviewed: a route added by one story is covered by the guard or proxy matcher another story owns; no endpoint is left without authorization; `app`/`bff` isolation and the never-log list hold in the files several stories touched (AGENTS.md §3, §7)                                                                                                                                                                                                                         |
| Merge       | The preview against `dev` is clean                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## `epic-review.md`

Front matter per `artifact-schema.md` → Epic review (`reviewed_commit` = `git rev-parse
--short=12 HEAD`, `base_commit` = the `dev` commit previewed against; the `commit` of each
document under `inputs` is that file's own last commit, `git log -1 --format=%h --abbrev=12 --
<path>`, not `HEAD`). Body:

```markdown
## Verdict

PASS | CHANGES_REQUIRED | BLOCKED — one sentence.

## Checks

| Command | Exit | Result |

## Epic AC delivery

| Epic AC | Story | Status |

## Findings

| # | Severity | Part | Where | Finding | Fix (a story to add, or the human action) |

## For the human

What to look at before merging, residual risks, follow-ups for the next epics.
```

## Verdict

- `PASS` — checks pass, every epic AC accounted for, merge preview clean, no blocking findings.
- `CHANGES_REQUIRED` + `backlog_gap` — something must be built or fixed: name each fix or missing
  story in `blocking_issues`; `backlog-sync` amends the backlog with them.
- `BLOCKED` — the checks cannot run, the tree is dirty, or the merge preview conflicts (the human
  resolves it; the epic branch is never rebased by the harness).
