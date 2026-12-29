import { weekReadSetup } from '../../../../test/support/week-use-case-fakes.js';
import { WeekNotReviewableError } from '../domain/errors.js';
import { ReviewableWeek } from './reviewable-week.js';

// The clock is Wednesday 2026-03-18, so the current week starts on 2026-03-16.
const setup = () => {
  const reads = weekReadSetup({
    history: [{ timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-02-09' }],
  });
  const [unitOfWork, , calendar] = reads.collaborators;
  const reviewable = new ReviewableWeek(calendar);
  return (week: string) =>
    unitOfWork.run((tx) =>
      reviewable.of({ workspaceId: reads.workspaceId, week }, tx),
    );
};

describe('ReviewableWeek.of (US-08-02-api AC-4, E3)', () => {
  it.each([
    ['the first week of use', '2026-02-09', '2026-02-15', '2026-02-08'],
    ['a week between', '2026-02-23', '2026-03-01', '2026-02-22'],
    ['the latest past week', '2026-03-09', '2026-03-15', '2026-03-08'],
  ])(
    'accepts %s with its Sunday and timezone (AC-4, AC-5)',
    async (_name, weekStart, weekEnd, sundayBefore) => {
      await expect(setup()(weekStart)).resolves.toEqual({
        weekStart,
        weekEnd,
        timeZone: 'Europe/Kyiv',
        // Monday 00:00 in Kyiv winter time is Sunday 22:00 UTC.
        bounds: {
          start: new Date(`${sundayBefore}T22:00:00.000Z`),
          end: new Date(`${weekEnd}T22:00:00.000Z`),
        },
      });
    },
  );

  it.each([
    ['the current week', '2026-03-16'],
    ['the next week', '2026-03-23'],
    ['the last week of the calendar', '9999-12-20'],
    ['the week before the first', '2026-02-02'],
    ['the first Monday of the calendar', '0001-01-01'],
  ])('refuses %s (AC-4)', async (_name, week) => {
    await expect(setup()(week)).rejects.toBeInstanceOf(WeekNotReviewableError);
  });
});
