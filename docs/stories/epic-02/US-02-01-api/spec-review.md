---
artifact_type: specification_review
story: US-02-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T13:09:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/clarification.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-02-01-api — Spec review

## Verdict

PASS. Spec v2 applies D-02-12 (AC-7 and the `descriptionVectors` cases), so no user input can reach a `500` any more. No blocking finding is left.

## Previous findings (v1)

| # | Status | Note |
| --- | --- | --- |
| F1 | resolved | D-02-12 is applied in AC-7, the DTO table (`\p{Cc}` except `\t\n\r`, checked after trim), the Cc/NEL reject vectors, the `\t` / `\r\n` accept vectors and the e2e U+0000 → `400` test |
| F2 | resolved | AC-3 and the DTO table name `is_string` |
| F3 | resolved | `stored` is filled on every accept entry, and `VectorSet` stays unchanged |
| F4 | resolved | The promotion timing is left to HUMAN_ACCEPTANCE (Open points) |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Testability | AC-2, AC-3 | `stopAtFirstError: false` (§7) and the existing `stringRule` validators, which fail on any non-string, make a non-string `name` or `description` collect several codes. For example, `5` gives `is_string` plus `control_characters` and the length code. AC-3 reads as if `is_string` is the only code. | The tests assert that `fieldErrors.<field>` contains `is_string`, not that it equals `["is_string"]`. Alternatively, the plan makes the Cc and length rules pass silently for a non-string. |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 and every clarification decision are in the spec: D-02-06…D-02-12 and C1. The Spec checklist items are covered too: endpoint, DTO order, response, migration, `cleanIdentity`, vectors and test levels. AC-6 follows R2.
- **Testability:** OK, apart from F5. Each error case has its own AC, and the concurrent create and the second Workspace have named tests.
- **Context:**
  - I verified these quotes against their sources: ADR-015 Stored name (steps 1–3, `\s` detail), PRJ-BR-010/011 (epic) and D-02-06…D-02-12 (`decisions.md`). They match.
  - D-02-12 is not in `context.md` v2, but it is binding through the APPROVED clarification (Q8). No `context_gap`.
- **Faithfulness:** OK.
  - The order normalize → `\p{Cc}` → 2–100 follows ADR-015 and D-02-08.
  - The Description order trim → `""`→`null` → Cc except tab/LF/CR → ≤1,000 follows D-02-07 and D-02-12.
  - Adding Unicode composition to the AC-4 key matches BRD D29, which wins over the epic wording.
- **Boundaries:** OK.
  - `projects` → `workspaces` goes only through the contract, as an application service.
  - No workflow is needed, because only `projects` writes.
  - The priority mapping lives only in the adapter, and no Prisma type is in a DTO.
  - The unique-violation detection is copied, not imported from identity.
  - `app` schema only, and the FK is `RESTRICT` (§6).
- **Security:** OK.
  - The endpoint uses `SessionGuard`, and the Workspace comes only from the principal (ADR-011).
  - `workspaceId` in the body → `400` (AC-6).
  - Name and description are never logged, and 4xx answers are not logged.
- **Contract:** OK. I recomputed every vector:
  - `\s` and `trim()` match U+00A0 and U+FEFF but not U+0085.
  - NFC gives `"Café"` and `"Йога"`.
  - The bounds are right: 2/100/101 units (emoji = 2) and 1,000/1,001 units.
  - `"\t a \r\n"` → `"a"`, and NEL alone or padded is rejected, not stored as `null`.
  - Key equality is tested in the api only (ADR-015).
- **Conventions:** OK.
  - ADR-005, 006, 008, 011, 012, 015 and 016 are applied.
  - D-02-09 extends ADR-004 within its terms and is set for promotion.
  - No new convention is invented.
- **Size and quality:** OK. The two-module exception is justified (ADR-011), the helper is deferred (D-02-11), and the spec has no speculative layer.
- **Risk:** OK. `high` in both story and spec.
