import type {
  AttentionGoalRead,
  AttentionPlannedGoalRead,
  AttentionShareGoalRead,
  VersionAttentionRead,
  WeekAttentionRead,
} from '../application/week-attention.js';
import { WeekAttentionResponseDto } from './week-attention.response.dto.js';

const project = {
  id: '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11',
  name: 'Health',
  archived: false,
};
const goalRow = (
  patch: Partial<AttentionGoalRead> = {},
): AttentionGoalRead => ({
  goalId: '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22',
  name: 'Run',
  completed: false,
  archived: false,
  project,
  minutes: 40,
  ...patch,
});
const planned = (
  patch: Partial<AttentionPlannedGoalRead> = {},
): AttentionPlannedGoalRead => ({
  ...goalRow(),
  actual: 100 / 3,
  plannedAttention: 40,
  ...patch,
});
const unplanned = (
  patch: Partial<AttentionShareGoalRead> = {},
): AttentionShareGoalRead => ({
  ...goalRow({ goalId: '2d3e4f50-8a6f-4c52-9b1a-2f7f2d0a1c33', minutes: 10 }),
  actual: 25,
  ...patch,
});
const version = (
  patch: Partial<VersionAttentionRead> = {},
): VersionAttentionRead => ({
  version: 2,
  focusMinutes: 40,
  unplannedMinutes: 10,
  focus: 80,
  unplanned: 20,
  goals: [planned()],
  unplannedGoals: [unplanned()],
  ...patch,
});
const read = (patch: Partial<WeekAttentionRead> = {}): WeekAttentionRead => ({
  weekStart: '2026-03-16',
  timeZone: 'Europe/Kyiv',
  trackedMinutes: 50,
  goals: [goalRow()],
  original: version({ version: 1 }),
  current: version(),
  dayMinutes: [{ goalId: goalRow().goalId, date: '2026-03-16', minutes: 40 }],
  ...patch,
});
const plain = (dto: object) =>
  JSON.parse(JSON.stringify(dto)) as Record<string, any>;
const keys = (value: object) => Object.keys(value).sort();

describe('WeekAttentionResponseDto.from (US-06-11-api AC-2, AC-4, AC-5)', () => {
  it('has exactly the keys of the body, of a version and of each Goal row kind, no workspaceId and no priority (AC-2)', () => {
    const body = plain(WeekAttentionResponseDto.from(read()));

    expect(keys(body)).toEqual([
      'current',
      'goals',
      'original',
      'timeZone',
      'trackedMinutes',
      'weekStart',
    ]);
    expect(keys(body.goals[0])).toEqual([
      'archived',
      'completed',
      'goalId',
      'minutes',
      'name',
      'project',
    ]);
    expect(keys(body.goals[0].project)).toEqual(['archived', 'id', 'name']);
    expect(keys(body.current)).toEqual([
      'focus',
      'focusMinutes',
      'goals',
      'unplanned',
      'unplannedGoals',
      'unplannedMinutes',
      'version',
    ]);
    expect(keys(body.current.goals[0])).toEqual([
      'actual',
      'archived',
      'completed',
      'goalId',
      'minutes',
      'name',
      'plannedAttention',
      'project',
    ]);
    expect(keys(body.current.unplannedGoals[0])).toEqual([
      'actual',
      'archived',
      'completed',
      'goalId',
      'minutes',
      'name',
      'project',
    ]);
    expect(JSON.stringify(body)).not.toMatch(/workspace|priority/i);
  });

  it('copies the values as they are, shares unrounded (AC-2)', () => {
    const body = plain(WeekAttentionResponseDto.from(read()));

    expect(body).toMatchObject({
      weekStart: '2026-03-16',
      timeZone: 'Europe/Kyiv',
      trackedMinutes: 50,
    });
    expect(body.current.goals[0].actual).toBe(100 / 3);
    expect(body.original.version).toBe(1);
    expect(body.current).toMatchObject({
      version: 2,
      focusMinutes: 40,
      unplannedMinutes: 10,
      focus: 80,
      unplanned: 20,
    });
    expect(body.current.goals[0].plannedAttention).toBe(40);
  });

  it('keeps every share of a week without tracked minutes null, never 0 (AC-4)', () => {
    const empty = version({
      focusMinutes: 0,
      unplannedMinutes: 0,
      focus: null,
      unplanned: null,
      goals: [planned({ minutes: 0, actual: null })],
      unplannedGoals: [],
    });

    const body = plain(
      WeekAttentionResponseDto.from(
        read({
          trackedMinutes: 0,
          goals: [],
          original: empty,
          current: empty,
        }),
      ),
    );

    expect(body.current.focus).toBeNull();
    expect(body.current.unplanned).toBeNull();
    expect(body.current.goals[0].actual).toBeNull();
    expect(body.current.goals[0].minutes).toBe(0);
    expect(body.current.unplannedGoals).toEqual([]);
    expect(body.goals).toEqual([]);
  });

  it('keeps original and current null, not absent, without a confirmed plan (AC-5)', () => {
    const body = plain(
      WeekAttentionResponseDto.from(read({ original: null, current: null })),
    );

    expect(body.original).toBeNull();
    expect(body.current).toBeNull();
    expect(keys(body)).toContain('original');
    expect(keys(body)).toContain('current');
    expect(body.goals).toHaveLength(1);
  });

  it('does not copy a field the read carries beyond the contract (AC-2)', () => {
    const leaky = read({
      goals: [{ ...goalRow(), workspaceId: 'ws-1', priority: 2 } as never],
    });

    const body = plain(WeekAttentionResponseDto.from(leaky));

    expect(keys(body.goals[0])).toEqual([
      'archived',
      'completed',
      'goalId',
      'minutes',
      'name',
      'project',
    ]);
  });
});
