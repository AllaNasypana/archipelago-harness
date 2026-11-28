#!/usr/bin/env node
// Telemetry for analysing the delivery harness: one line per tool call and per subagent stop in
// .harness/tool-log.jsonl (not committed). Metadata only — tool, path, sizes — never file
// contents, prompts or full commands. Never blocks: any error exits 0.
// Report: node scripts/harness-report.mjs
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

try {
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  const root = process.env.CLAUDE_PROJECT_DIR ?? payload.cwd ?? process.cwd();
  const size = (value) => (value == null ? 0 : Buffer.byteLength(JSON.stringify(value)));
  const local = (path) => (path ? relative(root, path) || '.' : undefined);

  let stage = null;
  let story = null;
  try {
    const state = readFileSync(join(root, 'docs/workflow/workflow-state.yaml'), 'utf8');
    stage = /^current_stage:\s*(\S+)/m.exec(state)?.[1] ?? null;
    story = /^story:\s*\n\s+id:\s*(\S+)/m.exec(state)?.[1] ?? null;
  } catch {}

  const input = payload.tool_input ?? {};
  const record = {
    ts: new Date().toISOString(),
    event: payload.hook_event_name,
    session: payload.session_id,
    agent: payload.agent_id ?? null,
    agent_type: payload.agent_type ?? null,
    stage: stage === 'null' ? null : stage,
    story,
    tool: payload.tool_name ?? null,
    path: local(input.file_path ?? input.path ?? input.notebook_path),
    range: input.offset || input.limit ? [input.offset ?? 0, input.limit ?? null] : undefined,
    pattern: input.pattern?.slice(0, 80),
    // Without the leading `cd <dir> &&`, which would use up the 60 characters.
    command: input.command
      ?.split('\n')[0]
      .replace(/^(?:cd\s+(?:"[^"]*"|'[^']*'|\S+)\s*(?:&&|;)\s*)+/, '')
      .slice(0, 60),
    skill: input.skill,
    subagent: input.subagent_type,
    model: input.model,
    in_bytes: size(payload.tool_input),
    out_bytes: size(payload.tool_response),
    transcript: payload.agent_transcript_path ?? payload.transcript_path,
    keys: payload.hook_event_name === 'PostToolUse' ? undefined : Object.keys(payload),
  };
  mkdirSync(join(root, '.harness'), { recursive: true });
  appendFileSync(join(root, '.harness/tool-log.jsonl'), `${JSON.stringify(record)}\n`);
} catch {}
