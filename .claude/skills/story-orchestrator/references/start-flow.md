# Start Flow — `/so:start <StoryId>`

Activate one story. Runs no stage.

```bash
node scripts/harness.mjs start <StoryId>
```

The script refuses unless: an epic is `IN_DELIVERY` and no story is active; the current branch is
the epic branch; `apps/` and `packages/` have no uncommitted changes (so `base_commit` diffs only
this story — the human commits or stashes leftovers first); the story is `READY` in the active
backlog and its `story.md` exists; its `depends_on` story is `DONE`; every story above it in the
backlog table is `DONE` or `DROPPED`.

The last one the human may override: list the earlier stories, ask (never in Auto Mode), and on a
yes run `start <StoryId> --out-of-order "<their words>"`; the confirmation is kept in the
`ACTIVATED` event.

On success the story is `ACTIVE` in the backlog and the first stage is `CONTEXT`. Report the
story, layer, risk (and whether `HUMAN_PLAN_APPROVAL` will apply), the dependency, and the next
command: `/so:run`.
