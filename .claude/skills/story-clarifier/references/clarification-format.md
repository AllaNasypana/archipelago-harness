# `clarification.md` format

Keep the section order so diffs stay readable. Question IDs are stable: never renumber, only
append. What the repository already answers stays in `context.md`; this file holds only what was
asked.

```markdown
---
artifact_type: clarification
story: US-03-02-api
layer: api
version: 1
status: DRAFT # APPROVED after the human's explicit yes
interview: in-progress # in-progress | done
updated_at: <runtime ISO-8601>
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 1 }
---

# US-03-02-api — Clarification

## Questions

### Q1 [concurrency] — Duplicate name under concurrent create

- **Status:** open | answered | assumed | deferred | vetoed-repo-answer
- **Question:** As asked.
- **Why it matters:** What changes in the spec, tests or design depending on the answer.
- **Recommended:** Suggested answer and reason.
- **Answer:** The human's words, verbatim.
- **Decision:** One line others can act on.
- **Owner:** Only for `deferred` — who can answer.

## Decisions

- C1 (Q1): … — story-level decisions.
- D-03-04 (Q3): … — recorded in the epic's decisions.md.

## Assumptions

- A1 (Q4): … — taken as true without explicit confirmation; challengeable later.

## Out of scope

- …

## Needs an ADR

- None. / Error response format — blocks this story (AGENTS.md §5).

## Spec checklist

What spec.md must cover, e.g.: endpoint and auth rule; DTO fields with bounds; error responses
for … ; uniqueness under concurrency; migration for … .

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given … when … then … .
- Out of scope added: … .
```

`context.md` is deliberately not under `inputs`: a later addition to the packet must not reopen
the interview. Category tags are listed in `context-builder`.
