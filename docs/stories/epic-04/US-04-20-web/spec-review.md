---
artifact_type: specification_review
story: US-04-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T11:51:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-20-web — Spec review

## Verdict

PASS. Spec v2 fixes both findings of review v1 and changes nothing else. The spec still covers
story AC-1…AC-4, C1–C3 and every Spec-checklist item, and matches the US-04-02-api contract.

## Previous findings (review v1)

| #   | Status   | How                                                                                                                                                                                                              |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | AC-1 now reads "computes no date from a clock, whatever the server clock's date". Tests → Time adds one adapter case with `vi.setSystemTime` on another day and the token mocked, restoring real timers after it |
| F2  | resolved | AC-3 now states the api-`401` case as "the api's `session_invalid` or `session_expired` code unchanged", which matches the BFF-and-data table                                                                    |

## Findings

None.

## Checked

- **Coverage:** OK. Story AC-1…AC-4 map to spec AC-1…AC-4. C1 maps to AC-2 and Out of scope, C2 to Out of scope, and C3 to AC-1, AC-4 and the Adapter section. Every Spec-checklist item (route, shape, adapter, error mapping, session, test matrix, no UI) is present.
- **Testability:** OK. Every error and edge case has its own test row. The AC-1 clock-independence case uses `vi.setSystemTime` without fake timers, which the repository already does (`features/auth/hooks/use-retry-countdown.spec.ts`). Because the token is mocked, the expiry check in `getLiveAccessToken` stays outside the test.
- **Context:** OK. Each quote under Sources is either met or listed in Out of scope as "met by design". I re-opened these sources:
  - ADR-014 → Web (l.97–100)
  - D-04-16 (epic-04 `decisions.md` l.247)
  - D-04-08 (l.108)
  - D-03-41 (epic-03 `decisions.md` l.658)
  - CON-AC-06 (epic l.213)

  Each quote matches its source. D-03-41 reaches this story through pattern 07/11 (context R2), and its client-side half (`/api/session/clear`) correctly falls to the first client consumer (spec BFF and data).

- **Faithfulness:** OK. The spec adds nothing beyond the story, C1–C3 and the quoted rules. The PRD CT-02 drift is settled as BRD first (D-04-14).
- **Boundaries:** OK. The adapter is `lib/api`, starts with `import 'server-only'` and imports no feature (pattern 08). The route only composes. Errors go through `apiFailure`/`bffErrorResponse` (pattern 07). The route uses no `sessionFailureResponse` and no `withSameOrigin` (pattern 11). The story changes neither the `bff` schema nor the module map.
- **Security:** OK. The token comes only from `getLiveAccessToken` and never appears in a response. The NestJS body is dropped. The response sets `no-store` and the fetch uses `cache: 'no-store'`. No Workspace id is sent (ADR-011), nothing is logged, no cookie is written, and a GET needs no CSRF guard.
- **Contract:** OK. `GET /api/v1/weeks/today`, the `200 { today, weekStart, weekEnd }` body, the `401` codes and `500 internal_error` all match US-04-02-api AC-1/5/6 and the generated `GetTodayData`. The story mirrors no field, so it needs no vector set (US-04-02-api C3).
- **Design (web):** OK. Not applicable: the story has no UI, strings or mockups. The Next.js choice cites `15-route-handlers.md`.
- **Conventions:** OK. The spec introduces no new convention.
- **Size and quality:** OK. One adapter and one route. The spec has no speculative layer and copies no rule text.
- **Risk:** OK: `normal` in the story, the spec and the invocation.
