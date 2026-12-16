// @vitest-environment node
import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { requireTodayWeek } from '@/features/goals';
import { getWeekOf } from '@/lib/api/get-week-of';
import { getWeekPlanningState, type PlanningState } from '@/lib/api/get-week-planning-state';
import { weekView } from '@/test/fixtures/week-view';
import { requireWeekView } from './require-week-view';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/features/goals', () => ({ requireTodayWeek: vi.fn() }));
vi.mock('@/lib/api/get-week-of', () => ({ getWeekOf: vi.fn() }));
vi.mock('@/lib/api/get-week-planning-state', () => ({ getWeekPlanningState: vi.fn() }));

// React `cache` only dedupes inside a server render; this stand-in memoizes by arguments per test.
const memo = vi.hoisted(() => new Map<string, unknown>());
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache:
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A): R => {
      const key = JSON.stringify(args);
      if (!memo.has(key)) memo.set(key, fn(...args));
      return memo.get(key) as R;
    },
}));

const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];
const readToday = vi.mocked(requireTodayWeek);
const readState = vi.mocked(getWeekPlanningState);
const readWeekOf = vi.mocked(getWeekOf);
const redirectMock = vi.mocked(redirect);
const withoutKeys = <T extends object>(value: T, keys: string[]) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
const TODAY = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const state = withoutKeys(weekView(), ['today']);
const apiState = { ...state, timeZone: 'Europe/Kyiv' } as unknown as PlanningState;
const refused = (code: 'calendar_date' | 'monday') => ({
  ok: false as const,
  status: 400,
  error: { code: 'validation_failed', fieldErrors: { week: [code] } },
});
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});
const monday = (weekStart: string, weekEnd: string) => ({
  ok: true as const,
  data: { weekStart, weekEnd },
});

beforeEach(() => {
  memo.clear();
  redirectMock.mockClear();
  readToday.mockReset().mockResolvedValue(TODAY);
  // The adapter drops the time zone, so the use case receives the state without it.
  readState
    .mockReset()
    .mockResolvedValue({ ok: true, data: withoutKeys(apiState, ['timeZone']) as PlanningState });
  readWeekOf.mockReset();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireWeekView without a week (US-06-19-web AC-1)', () => {
  it('reads today, then the planning state of the current week, and keeps the URL (AC-1)', async () => {
    expect(await requireWeekView('en', undefined, 'plan')).toEqual(weekView());

    expect(readToday).toHaveBeenCalledExactlyOnceWith('en');
    expect(readState).toHaveBeenCalledExactlyOnceWith('2026-11-23');
    expect(readWeekOf).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('joins the api today to the planning state, without the time zone (AC-1)', async () => {
    const view = await requireWeekView('uk', undefined, 'history');

    expect(view?.today).toBe('2026-11-25');
    expect(view).not.toHaveProperty('timeZone');
  });

  it('reads once for the gates that share it (AC-1)', async () => {
    await requireWeekView('en', undefined, 'plan');
    await requireWeekView('en', undefined, 'plan');

    expect(readState).toHaveBeenCalledOnce();
    expect(readToday).toHaveBeenCalledOnce();
  });
});

describe('requireWeekView with a week the api accepts (US-06-19-web AC-1)', () => {
  it('reads today and the planning state of that week and keeps the URL (AC-1)', async () => {
    const past = { ...state, weekStart: '2026-11-09', kind: 'past' as const };
    readState.mockResolvedValue({ ok: true, data: past as PlanningState });

    expect(await requireWeekView('en', '2026-11-09', 'plan')).toEqual({
      today: '2026-11-25',
      ...past,
    });

    expect(readToday).toHaveBeenCalledOnce();
    expect(readState).toHaveBeenCalledExactlyOnceWith('2026-11-09');
    expect(readWeekOf).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});

describe('requireWeekView with a week that is not a date shape (US-06-19-web AC-2)', () => {
  it.each([
    ['plan', 'en', '/en/weekly-focus'],
    ['history', 'uk', '/uk/weekly-focus?tab=history'],
    ['comparison', 'en', '/en/weekly-focus?tab=comparison'],
  ] as const)(
    'replaces the URL with the bare page, tab %s kept, reading nothing (AC-2)',
    async (tab, locale, href) => {
      await expect(requireWeekView(locale, null, tab)).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectMock).toHaveBeenCalledExactlyOnceWith(href, 'replace');
      expect(readToday).not.toHaveBeenCalled();
      expect(readState).not.toHaveBeenCalled();
      expect(readWeekOf).not.toHaveBeenCalled();
    },
  );
});

describe('requireWeekView with a week the planning state refuses (US-06-19-web AC-2, D-06-06)', () => {
  it.each([
    ['a Wednesday', '2026-12-02', 'monday', ['2026-11-30', '2026-12-06'], '2026-11-30'],
    [
      '9999-12-21, inside the last week',
      '9999-12-21',
      'calendar_date',
      ['9999-12-20', '9999-12-26'],
      '9999-12-20',
    ],
  ] as const)(
    'replaces %s with the Monday the api names (AC-2)',
    async (_name, week, code, [weekStart, weekEnd], expected) => {
      readState.mockResolvedValue(refused(code));
      readWeekOf.mockResolvedValue(monday(weekStart, weekEnd));

      await expect(requireWeekView('en', week, 'plan')).rejects.toThrow('NEXT_REDIRECT');

      expect(readWeekOf).toHaveBeenCalledExactlyOnceWith(week);
      expect(redirectMock).toHaveBeenCalledExactlyOnceWith(
        `/en/weekly-focus?week=${expected}`,
        'replace',
      );
    },
  );

  it.each([
    ['history', '/uk/weekly-focus?week=9999-12-20&tab=history', 'uk'],
    ['comparison', '/en/weekly-focus?week=9999-12-20&tab=comparison', 'en'],
  ] as const)('keeps the %s tab when it corrects the week (AC-2)', async (tab, href, locale) => {
    readState.mockResolvedValue(refused('monday'));
    readWeekOf.mockResolvedValue(monday('9999-12-20', '9999-12-26'));

    await expect(requireWeekView(locale, '9999-12-21', tab)).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith(href, 'replace');
  });

  it('replaces 9999-12-27, which the api refuses too, with the bare page, tab kept (AC-2)', async () => {
    readState.mockResolvedValue(refused('calendar_date'));
    readWeekOf.mockResolvedValue(refused('calendar_date'));

    await expect(requireWeekView('en', '9999-12-27', 'history')).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/en/weekly-focus?tab=history', 'replace');
  });

  it('replaces the URL with the bare page when the api gives the week back, a loop guard (AC-2)', async () => {
    readState.mockResolvedValue(refused('monday'));
    readWeekOf.mockResolvedValue(monday('2026-12-02', '2026-12-08'));

    await expect(requireWeekView('en', '2026-12-02', 'plan')).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/en/weekly-focus', 'replace');
  });

  it('answers the Load error, not a redirect, when the week-of read fails otherwise (AC-2, AC-7)', async () => {
    readState.mockResolvedValue(refused('monday'));
    readWeekOf.mockResolvedValue(failure(500, 'unexpected'));

    expect(await requireWeekView('en', '2026-12-02', 'plan')).toBeNull();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});

describe('requireWeekView when the session ended (US-06-19-web AC-7, ADR-010)', () => {
  it.each(SESSION_CODES)(
    'runs the session redirect for the planning state %s (AC-7)',
    async (code) => {
      readState.mockResolvedValue(failure(401, code));

      await expect(requireWeekView('uk', undefined, 'plan')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it('runs the session redirect for the week-of read (AC-7)', async () => {
    readState.mockResolvedValue(refused('monday'));
    readWeekOf.mockResolvedValue(failure(401, 'session_expired'));

    await expect(requireWeekView('en', '2026-12-02', 'plan')).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectIfSessionEnded).toHaveBeenCalledWith('en', 'session_expired');
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('lets the redirect of the today read propagate (AC-7)', async () => {
    readToday.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(requireWeekView('en', '2026-11-23', 'plan')).rejects.toThrow('NEXT_REDIRECT');
  });
});

describe('requireWeekView on a failed read (US-06-19-web AC-7)', () => {
  it.each([
    ['500', failure(500, 'unexpected')],
    ['429', failure(429, 'rate_limited')],
    ['403', failure(403, 'forbidden')],
  ])('answers null, the Load error, for a planning state %s (AC-7)', async (_name, result) => {
    readState.mockResolvedValue(result);

    expect(await requireWeekView('en', undefined, 'plan')).toBeNull();
    expect(await requireWeekView('en', '2026-11-30', 'plan')).toBeNull();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('answers null when the api today is unreadable, with or without a week (AC-7)', async () => {
    readToday.mockResolvedValue(null);

    expect(await requireWeekView('en', undefined, 'plan')).toBeNull();
    expect(await requireWeekView('en', '2026-11-23', 'plan')).toBeNull();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
