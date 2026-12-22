import type {
  PlanGoalRow,
  WeeklyPlanRead,
} from '../application/weekly-plan-assembler.js';
import { WeeklyPlanResponseDto } from './weekly-plan.response.dto.js';

const CONFIRMED = new Date('2026-03-18T12:00:00.100Z');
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
const plain = (dto: object) =>
  JSON.parse(JSON.stringify(dto)) as {
    plan: {
      goals: {
        completed: boolean;
        archived: boolean;
        plannedAttention: number;
        project: { archived: boolean };
      }[];
    } | null;
  };
const read = (plan: WeeklyPlanRead['plan']): WeeklyPlanRead => ({
  weekStart: '2026-03-16',
  timeZone: 'Europe/Kyiv',
  plan,
});

describe('WeeklyPlanResponseDto.from (US-06-03-api AC-1, AC-2, AC-3)', () => {
  it('maps No Confirmed Plan to the week, its zone and plan null (AC-1)', () => {
    const dto = WeeklyPlanResponseDto.from(read(null));

    expect(plain(dto)).toEqual({
      weekStart: '2026-03-16',
      timeZone: 'Europe/Kyiv',
      plan: null,
    });
  });

  it('maps a plan to ISO UTC with milliseconds, originalVersion 1 and exactly its keys (AC-2)', () => {
    const dto = WeeklyPlanResponseDto.from(
      read({
        version: 1,
        confirmedAt: CONFIRMED,
        goals: [row()],
        totalPlannedAttention: 40,
        unallocated: 60,
        needsReview: true,
        needsReviewReasons: ['unallocated'],
      }),
    );

    expect(Object.keys(dto).sort()).toEqual(['plan', 'timeZone', 'weekStart']);
    expect(JSON.parse(JSON.stringify(dto)).plan).toEqual({
      version: 1,
      originalVersion: 1,
      confirmedAt: '2026-03-18T12:00:00.100Z',
      goals: [
        {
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
        },
      ],
      totalPlannedAttention: 40,
      unallocated: 60,
      needsReview: true,
      needsReviewReasons: ['unallocated'],
    });
  });

  it('keeps originalVersion at 1 for a Current version above 1 (AC-2, BR-020)', () => {
    const dto = WeeklyPlanResponseDto.from(
      read({
        version: 3,
        confirmedAt: CONFIRMED,
        goals: [row({ plannedAttention: 100 })],
        totalPlannedAttention: 100,
        unallocated: 0,
        needsReview: false,
        needsReviewReasons: [],
      }),
    );

    expect(plain(dto).plan).toMatchObject({ version: 3, originalVersion: 1 });
  });

  it('carries the live flags of a Completed, archived or archived-Project Goal beside the stored allocation (AC-3)', () => {
    const dto = WeeklyPlanResponseDto.from(
      read({
        version: 1,
        confirmedAt: CONFIRMED,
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
    );

    expect(
      plain(dto).plan!.goals.map((g) => [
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

  it('maps the reasons and the causing Goals through (AC-1, AC-5)', () => {
    const dto = WeeklyPlanResponseDto.from(
      read({
        version: 1,
        confirmedAt: CONFIRMED,
        goals: [
          row({ archived: true, causesNeedsReview: true }),
          row({ causesNeedsReview: false }),
        ],
        totalPlannedAttention: 80,
        unallocated: 20,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      }),
    );

    const { plan } = JSON.parse(JSON.stringify(dto)) as {
      plan: {
        needsReviewReasons: string[];
        goals: { causesNeedsReview: boolean }[];
      };
    };
    expect(plan.needsReviewReasons).toEqual(['unallocated', 'inactive_goals']);
    expect(plan.goals.map((g) => g.causesNeedsReview)).toEqual([true, false]);
  });
});
