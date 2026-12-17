import type {
  PlanGoalRow,
  PlanVersionRead,
  WeeklyPlanVersionsRead,
} from '../application/weekly-plan-assembler.js';
import { WeeklyPlanVersionsResponseDto } from './weekly-plan-versions.response.dto.js';

const row = (patch: Partial<PlanGoalRow> = {}): PlanGoalRow => ({
  goalId: '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22',
  plannedAttention: 40,
  name: 'Run',
  completed: false,
  archived: false,
  project: {
    id: '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11',
    name: 'Health',
    archived: false,
  },
  causesNeedsReview: false,
  ...patch,
});
const item = (patch: Partial<PlanVersionRead> = {}): PlanVersionRead => ({
  number: 1,
  confirmedAt: new Date('2026-03-18T12:00:00.100Z'),
  original: true,
  current: true,
  goals: [row()],
  totalPlannedAttention: 40,
  unallocated: 60,
  needsReview: true,
  needsReviewReasons: ['unallocated'],
  ...patch,
});
const read = (versions: PlanVersionRead[]): WeeklyPlanVersionsRead => ({
  weekStart: '2026-03-16',
  timeZone: 'Europe/Kyiv',
  version: versions[0]?.number ?? 0,
  versions,
});
const plain = (dto: object) =>
  JSON.parse(JSON.stringify(dto)) as {
    items: Record<string, unknown>[] &
      {
        goals: Record<string, unknown>[];
      }[];
  } & Record<string, unknown>;

describe('WeeklyPlanVersionsResponseDto.from (US-06-10-api AC-1, AC-2)', () => {
  it('maps No Confirmed Plan to the week, its zone, version 0 and no items (AC-1)', () => {
    const dto = WeeklyPlanVersionsResponseDto.from(read([]));

    expect(plain(dto)).toEqual({
      weekStart: '2026-03-16',
      timeZone: 'Europe/Kyiv',
      version: 0,
      items: [],
    });
  });

  it('maps confirmedAt to ISO UTC with milliseconds and keeps the order of the versions (AC-1)', () => {
    const dto = WeeklyPlanVersionsResponseDto.from(
      read([
        item({
          number: 2,
          original: false,
          confirmedAt: new Date('2026-03-19T08:00:00.500Z'),
        }),
        item({ number: 1, current: false }),
      ]),
    );

    const body = plain(dto);
    expect(body.version).toBe(2);
    expect(
      body.items.map((i) => [i.number, i.confirmedAt, i.original, i.current]),
    ).toEqual([
      [2, '2026-03-19T08:00:00.500Z', false, true],
      [1, '2026-03-18T12:00:00.100Z', true, false],
    ]);
  });

  it('has exactly the keys of the body, of an item and of a Goal row, with no priority and no originalVersion (AC-1, AC-2)', () => {
    const dto = WeeklyPlanVersionsResponseDto.from(read([item()]));

    const body = plain(dto);
    expect(Object.keys(body).sort()).toEqual([
      'items',
      'timeZone',
      'version',
      'weekStart',
    ]);
    const first = body.items[0] as unknown as Record<string, unknown>;
    expect(Object.keys(first).sort()).toEqual([
      'confirmedAt',
      'current',
      'goals',
      'needsReview',
      'needsReviewReasons',
      'number',
      'original',
      'totalPlannedAttention',
      'unallocated',
    ]);
    const goals = first.goals as Record<string, unknown>[];
    expect(Object.keys(goals[0]!).sort()).toEqual([
      'archived',
      'causesNeedsReview',
      'completed',
      'goalId',
      'name',
      'plannedAttention',
      'project',
    ]);
    expect(Object.keys(goals[0]!.project as object).sort()).toEqual([
      'archived',
      'id',
      'name',
    ]);
    expect(JSON.stringify(dto)).not.toMatch(/priority|originalVersion/i);
  });

  it('carries the live flags of a Completed, archived or archived-Project Goal beside the stored allocation (AC-2)', () => {
    const dto = WeeklyPlanVersionsResponseDto.from(
      read([
        item({
          goals: [
            row({ completed: true, plannedAttention: 25 }),
            row({ archived: true }),
            row({
              plannedAttention: 35,
              project: { id: 'p-9', name: 'Old', archived: true },
            }),
          ],
          totalPlannedAttention: 100,
          unallocated: 0,
          needsReview: false,
          needsReviewReasons: [],
        }),
      ]),
    );

    const goals = (plain(dto).items[0] as unknown as { goals: PlanGoalRow[] })
      .goals;
    expect(
      goals.map((g) => [
        g.completed,
        g.archived,
        g.project.archived,
        g.plannedAttention,
      ]),
    ).toEqual([
      [true, false, false, 25],
      [false, true, false, 40],
      [false, false, true, 35],
    ]);
  });

  it('maps the reasons and the causing Goals of an item through (AC-1, AC-5)', () => {
    const dto = WeeklyPlanVersionsResponseDto.from(
      read([
        item({
          goals: [row({ archived: true, causesNeedsReview: true }), row()],
          needsReviewReasons: ['unallocated', 'inactive_goals'],
        }),
      ]),
    );

    const first = plain(dto).items[0] as unknown as {
      needsReviewReasons: string[];
      goals: { causesNeedsReview: boolean }[];
    };
    expect(first.needsReviewReasons).toEqual(['unallocated', 'inactive_goals']);
    expect(first.goals.map((g) => g.causesNeedsReview)).toEqual([true, false]);
  });
});
