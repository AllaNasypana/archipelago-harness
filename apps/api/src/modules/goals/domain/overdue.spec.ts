import { isOverdue } from './overdue.js';

const TODAY = '2026-06-15';
const goal = (
  overrides: Partial<Parameters<typeof isOverdue>[0]> = {},
): Parameters<typeof isOverdue>[0] => ({
  status: 'active',
  archived: false,
  deadline: '2026-06-14',
  ...overrides,
});

describe('isOverdue (FR-021, D13)', () => {
  it.each([
    ['one day before today', '2026-06-14'],
    ['a month before today', '2026-05-15'],
    ['a year before today', '2025-06-15'],
    ['the previous year end', '2025-12-31'],
  ])(
    'is true for an Active, non-archived Goal with the Deadline %s (AC-1)',
    (_label, deadline) => {
      expect(isOverdue(goal({ deadline }), TODAY)).toBe(true);
    },
  );

  it.each([
    ['the Deadline is today', goal({ deadline: TODAY })],
    ['the Deadline is tomorrow', goal({ deadline: '2026-06-16' })],
    ['the Deadline is far in the future', goal({ deadline: '2030-01-01' })],
    ['there is no Deadline', goal({ deadline: null })],
    [
      'the Goal is Completed with a past Deadline',
      goal({ status: 'completed' }),
    ],
    ['the Goal is archived with a past Deadline', goal({ archived: true })],
    [
      'the Goal is Completed and archived with a past Deadline',
      goal({ status: 'completed', archived: true }),
    ],
  ])('is false when %s (AC-2)', (_label, input) => {
    expect(isOverdue(input, TODAY)).toBe(false);
  });

  it('compares calendar dates across a month and year boundary, not as numbers of days (AC-2)', () => {
    expect(isOverdue(goal({ deadline: '2026-01-01' }), '2026-01-01')).toBe(
      false,
    );
    expect(isOverdue(goal({ deadline: '2025-12-31' }), '2026-01-01')).toBe(
      true,
    );
    expect(isOverdue(goal({ deadline: '2026-02-01' }), '2026-01-31')).toBe(
      false,
    );
  });
});
