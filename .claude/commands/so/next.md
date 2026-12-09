---
description: Advance the workflow by one stage.
argument-hint: '[continue]'
---

Use the story-orchestrator Skill in `continue` mode (`references/run-flow.md`). Arguments:
$ARGUMENTS (`continue` clears a block the human looked at).

At most one stage and one stage Skill. CLARIFICATION is an interview with the human and never
runs in Auto Mode. Stop at human gates. Record the transition only through
`node scripts/harness.mjs record …`. Finish with the Report.
