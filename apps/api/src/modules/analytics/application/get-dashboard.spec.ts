import { vi } from 'vitest';
import { weekReadSetup } from '../../../../test/support/week-use-case-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ContributionMinutes } from '../../contributions/contracts/index.js';
import type { PlanBaselines } from '../../focus/contracts/index.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekStatus } from '../../weeks/contracts/index.js';
import type { TimeZoneEntry } from '../../weeks/domain/week.js';
import type { DashboardPeriod } from '../domain/dashboard.js';
import { GetDashboard } from './get-dashboard.js';
import { WeekAttention } from './week-attention.js';

// The clock of `weekReadSetup` is Wednesday 2026-03-18.
const CURRENT = '2026-03-16';
const PREVIOUS = '2026-03-09';

const since = (effectiveFromWeek: string): TimeZoneEntry[] => [
  { timeZone: 'UTC', effectiveFromWeek },
];

function setup(
  options: {
    firstWeek?: string;
    finalized?: string[];
    gate?: Promise<void>;
  } = {},
) {
  const base = weekReadSetup({
    history: since(options.firstWeek ?? '2000-01-03'),
  });
  const [unitOfWork, callerWorkspace, calendar] = base.collaborators;
  const minutes = { byGoal: vi.fn(() => Promise.resolve([])) };
  const baselines = { of: vi.fn(() => Promise.resolve(null)) };
  const goals = { summariesOf: vi.fn(() => Promise.resolve(new Map())) };
  const status = {
    finalizedOf: vi.fn(
      async (
        ref: { workspaceId: string; dates: string[] },
        _tx: TransactionContext,
      ) => {
        await options.gate;
        const finalized =
          ref.workspaceId === base.workspaceId ? (options.finalized ?? []) : [];
        return new Set(ref.dates.filter((date) => finalized.includes(date)));
      },
    ),
  };
  const getDashboard = new GetDashboard(
    unitOfWork,
    callerWorkspace,
    calendar,
    status as unknown as WeekStatus,
    new WeekAttention(
      calendar,
      minutes as unknown as ContributionMinutes,
      baselines as unknown as PlanBaselines,
      goals as unknown as GoalReferences,
    ),
  );
  return {
    ...base,
    minutes,
    status,
    read: (period: DashboardPeriod) =>
      getDashboard.execute({ userId: base.userId, period }),
  };
}

describe('GetDashboard.execute finalization (US-07-01-api AC-1, AC-4, D69)', () => {
  it('is null for the current week, also when it is marked finalized (AC-1)', async () => {
    const t = setup({ finalized: [CURRENT] });

    await expect(t.read('current')).resolves.toMatchObject({
      period: 'current',
      weekStart: CURRENT,
      weekEnd: '2026-03-22',
      finalization: null,
    });
  });

  it.each([
    ['not_finalized', 'an open previous week', '2000-01-03', []],
    ['finalized', 'a finalized previous week', '2000-01-03', [PREVIOUS]],
    ['not_finalized', 'the first week of use', PREVIOUS, []],
    ['outside_reflection', 'a week before the first week', CURRENT, []],
    [
      'outside_reflection',
      'a finalized week before the first week',
      CURRENT,
      [PREVIOUS],
    ],
  ])(
    'is %s for %s (AC-1, AC-4)',
    async (finalization, _name, firstWeek, finalized) => {
      const t = setup({ firstWeek, finalized });

      await expect(t.read('previous')).resolves.toMatchObject({
        period: 'previous',
        weekStart: PREVIOUS,
        weekEnd: '2026-03-15',
        finalization,
      });
    },
  );
});

describe('GetDashboard.execute reads (US-07-01-api AC-1)', () => {
  it.each(['current', 'previous'] as const)(
    'lists the history once and reads the Clock once for the %s week (AC-1)',
    async (period) => {
      const t = setup();
      const now = vi.spyOn(t.clock, 'now');

      await t.read(period);

      expect(t.history.listed).toHaveLength(1);
      expect(now).toHaveBeenCalledTimes(1);
    },
  );

  it('does not read the minutes of a previous week until the finalized state has resolved (AC-1)', async () => {
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const t = setup({ gate });

    const pending = t.read('previous');
    // A rejection before the gate opens must fail the test, not go unhandled.
    pending.catch(() => undefined);
    await new Promise((resolve) => setImmediate(resolve));

    expect(t.status.finalizedOf).toHaveBeenCalledTimes(1);
    expect(t.minutes.byGoal).not.toHaveBeenCalled();

    release();
    await pending;
    expect(t.minutes.byGoal).toHaveBeenCalledTimes(1);
  });
});
