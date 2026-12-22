import {
  AffectedWeekResponseDto,
  GoalArchiveImpactResponseDto,
  GoalCompletionImpactResponseDto,
  ProjectArchiveImpactResponseDto,
} from './impact.response.dto.js';

const WEEKS = [
  { weekStart: '2026-03-16', weekEnd: '2026-03-22' },
  { weekStart: '2026-03-30', weekEnd: '2026-04-05' },
];

describe('ProjectArchiveImpactResponseDto.from (US-06-21-api AC-1, AC-4)', () => {
  it('carries exactly goalCount and weeks, each week as weekStart and weekEnd (AC-1)', () => {
    const dto = ProjectArchiveImpactResponseDto.from({
      goalCount: 3,
      weeks: WEEKS,
    });

    expect(Object.keys(dto).sort()).toEqual(['goalCount', 'weeks']);
    expect(dto.goalCount).toBe(3);
    expect(dto.weeks).toEqual(WEEKS);
    expect(dto.weeks[0]).toBeInstanceOf(AffectedWeekResponseDto);
    expect(Object.keys(dto.weeks[0]!).sort()).toEqual(['weekEnd', 'weekStart']);
  });

  it('answers an empty list, never null, for no week (AC-4)', () => {
    const dto = ProjectArchiveImpactResponseDto.from({
      goalCount: 0,
      weeks: [],
    });

    expect(dto.weeks).toEqual([]);
    expect(dto.goalCount).toBe(0);
  });
});

describe('GoalArchiveImpactResponseDto.from (US-06-21-api AC-2, AC-4)', () => {
  it('carries exactly weeks (AC-2)', () => {
    const dto = GoalArchiveImpactResponseDto.from({ weeks: WEEKS });

    expect(Object.keys(dto)).toEqual(['weeks']);
    expect(dto.weeks).toEqual(WEEKS);
  });

  it('answers an empty list, never null, for no week (AC-4)', () => {
    expect(GoalArchiveImpactResponseDto.from({ weeks: [] }).weeks).toEqual([]);
  });
});

describe('GoalCompletionImpactResponseDto.from (US-06-21-api AC-3, AC-4)', () => {
  it.each([true, false])(
    'carries exactly weeks and staysInCurrentWeek %s (AC-3)',
    (staysInCurrentWeek) => {
      const dto = GoalCompletionImpactResponseDto.from({
        weeks: WEEKS,
        staysInCurrentWeek,
      });

      expect(Object.keys(dto).sort()).toEqual(['staysInCurrentWeek', 'weeks']);
      expect(dto.weeks).toEqual(WEEKS);
      expect(dto.staysInCurrentWeek).toBe(staysInCurrentWeek);
    },
  );

  it('answers an empty list and false when nothing applies (AC-4)', () => {
    const dto = GoalCompletionImpactResponseDto.from({
      weeks: [],
      staysInCurrentWeek: false,
    });

    expect(dto).toEqual({ weeks: [], staysInCurrentWeek: false });
  });
});
