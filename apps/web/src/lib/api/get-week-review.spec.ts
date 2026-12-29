// @vitest-environment node
import {
  currentVersion,
  goalProgress,
  originalVersion,
  weekDays,
  weekGoalDays,
  weekProgress,
  weekReview,
} from '@/test/fixtures/week-review';
import { getWeekReview } from './get-week-review';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();

/** A compared version as the api sends it: Project IDs and fields the web does not read. */
function apiVersion(version: ReturnType<typeof currentVersion>) {
  const goal = <T extends { project: object }>(row: T) => ({
    ...row,
    project: { id: 'project-1', ...row.project },
    note: 'not read',
  });
  return {
    ...version,
    note: 'not read',
    goals: version.goals.map(goal),
    unplannedGoals: version.unplannedGoals.map(goal),
  };
}
const attention = (extra: object = {}) => ({
  trackedMinutes: 100,
  goals: [],
  original: apiVersion(originalVersion()),
  current: apiVersion(currentVersion()),
  ...extra,
});
/** A Goal's progress as the api sends it: a Project ID and a field the web does not read. */
const apiProgress = (goal = goalProgress()) => ({
  ...goal,
  project: { id: 'project-1', ...goal.project },
  note: 'not read',
});
/** A Goal's days as the api sends them: a Project ID and fields the web does not read. */
const apiGoalDays = (goal = weekGoalDays()) => ({
  ...goal,
  project: { id: 'project-1', ...goal.project },
  days: goal.days.map((day) => ({ ...day, note: 'not read' })),
  note: 'not read',
});
const body = (extra: object = {}) => ({
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  timeZone: 'Europe/Kyiv',
  status: 'pending',
  finalizedAt: null,
  reviewVersion: 'review-1',
  attention: attention(),
  progress: weekProgress().map(apiProgress),
  weeklyAttention: [],
  ...extra,
});
const answer = (value: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(value), { status }));

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://api.test');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'token-1' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  answer(body());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('getWeekReview request and body (AC-1, AC-2, AC-4)', () => {
  it('reads the encoded week with the bearer and no-store (AC-1)', async () => {
    await getWeekReview('2026-11-16/x');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/v1/reflections/weeks/2026-11-16%2Fx');
    expect(init).toMatchObject({
      method: 'GET',
      headers: { Authorization: 'Bearer token-1' },
      cache: 'no-store',
      signal: expect.any(AbortSignal),
    });
  });

  it('gives only the fields of the week, shares unrounded (AC-1)', async () => {
    const current = currentVersion({ focus: 100 / 3, unplanned: 200 / 3 });
    answer(body({ attention: attention({ current: apiVersion(current) }) }));

    expect(await getWeekReview('2026-11-16')).toStrictEqual({
      ok: true,
      data: weekReview({ current }),
    });
  });

  it('gives both versions null without a confirmed plan (AC-4)', async () => {
    answer(body({ attention: attention({ original: null, current: null }) }));

    expect(await getWeekReview('2026-11-16')).toStrictEqual({
      ok: true,
      data: weekReview({ original: null, current: null }),
    });
  });
});

describe('getWeekReview fields of Finalize Week (US-08-09-web AC-3, AC-4)', () => {
  it('gives the version, the zone and the time of finalization (AC-3, AC-4)', async () => {
    const finalizedAt = '2026-11-27T23:30:00.000Z';
    const fields = { status: 'finalized', finalizedAt, timeZone: 'Pacific/Auckland' };
    answer(body({ ...fields, reviewVersion: 'b'.repeat(64) }));

    expect(await getWeekReview('2026-11-16')).toMatchObject({
      data: { ...fields, reviewVersion: 'b'.repeat(64) },
    });
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is a number', 7],
  ])('answers unexpected when reviewVersion %s (AC-3)', async (_name, reviewVersion) => {
    answer(body({ reviewVersion }));

    expect(await getWeekReview('2026-11-16')).toEqual({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });
});

describe('getWeekReview progress (US-08-03-web AC-1, AC-3)', () => {
  const noPlan = attention({ original: null, current: null });
  const reversed = [...weekProgress()].reverse();

  it.each([
    ['with a plan', attention()],
    ['without a plan', noPlan],
  ])('keeps the order of the api %s (AC-1)', async (_name, read) => {
    answer(body({ attention: read, progress: reversed.map(apiProgress) }));

    expect(await getWeekReview('2026-11-16')).toMatchObject({ data: { progress: reversed } });
  });

  it('keeps an empty list empty (AC-3)', async () => {
    answer(body({ attention: noPlan, progress: [] }));

    expect(await getWeekReview('2026-11-16')).toStrictEqual({
      ok: true,
      data: weekReview({ original: null, current: null, progress: [] }),
    });
  });

  it('passes on a change that is not end minus start (AC-1)', async () => {
    const goal = goalProgress({ start: 20, end: 35, change: -7 });
    answer(body({ progress: [apiProgress(goal)] }));

    expect(await getWeekReview('2026-11-16')).toMatchObject({ data: { progress: [goal] } });
  });
});

describe('getWeekReview failures (AC-5, AC-6)', () => {
  it.each(['session_invalid', 'session_expired'])('keeps the code %s (AC-6)', async (code) => {
    answer({ code }, 401);

    expect(await getWeekReview('2026-11-16')).toEqual({ ok: false, status: 401, error: { code } });
  });

  it.each(['calendar_date', 'monday', 'week_not_reviewable'])(
    'keeps a 400 on week with %s (AC-5)',
    async (code) => {
      const error = { code: 'validation_failed', fieldErrors: { week: [code] } };
      answer(error, 400);

      expect(await getWeekReview('2026-11-16')).toEqual({ ok: false, status: 400, error });
    },
  );

  const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
  const withCurrent = (patch: object) =>
    body({ attention: attention({ current: { ...apiVersion(currentVersion()), ...patch } }) });
  const goalWithout = (field: 'deviation' | 'actual') => {
    const [first, ...rest] = apiVersion(currentVersion()).goals;
    return withCurrent({ goals: [{ ...first, [field]: undefined }, ...rest] });
  };

  it.each([
    ['another status', { code: 'unexpected' }, 500],
    ['a 404', { code: 'week_not_found' }, 404],
    ['a 400 on another field', { code: 'validation_failed', fieldErrors: { x: ['y'] } }, 400],
    ['an unknown status of the week', body({ status: 'open' }), 200],
    ['only the Current version', body({ attention: attention({ original: null }) }), 200],
    ['only the Original version', body({ attention: attention({ current: null }) }), 200],
    ['a version without focus', withCurrent({ focus: undefined }), 200],
    ['a Goal without deviation', goalWithout('deviation'), 200],
    ['a share without time', body({ attention: attention({ trackedMinutes: 0 }) }), 200],
    ['no attention', body({ attention: undefined }), 200],
  ])('answers unexpected for %s (AC-6)', async (_name, value, status) => {
    answer(value, status);

    expect(await getWeekReview('2026-11-16')).toEqual(unexpected);
  });

  const patched = (patch: object) => ({ progress: [{ ...apiProgress(), ...patch }] });

  it.each([
    ['no progress', { progress: undefined }],
    ['progress that is no array', { progress: {} }],
    ['an item without name', patched({ name: undefined })],
    ['an item without project', patched({ project: undefined })],
    ['a start of 7.5', patched({ start: 7.5 })],
    ['a negative end', patched({ end: -1 })],
    ['a change that is null', patched({ change: null })],
    [
      'no progress without a plan',
      { progress: undefined, attention: attention({ original: null, current: null }) },
    ],
  ])('answers unexpected for %s (US-08-03-web AC-5)', async (_name, extra) => {
    answer(body(extra));

    expect(await getWeekReview('2026-11-16')).toEqual(unexpected);
  });

  it('answers unexpected for a network error (AC-6)', async () => {
    fetchMock.mockRejectedValue(new Error('down'));

    expect(await getWeekReview('2026-11-16')).toEqual(unexpected);
  });
});

describe('getWeekReview cells (US-08-04-web AC-5)', () => {
  it('keeps the order of the api and only the fields of the type (AC-5)', async () => {
    const goals = [
      weekGoalDays({ goalId: 'goal-2', name: 'Ship the app', days: weekDays(0, 5) }),
      weekGoalDays({ days: weekDays(90, 0, 0, 0, 0, 0, 1) }),
    ];
    answer(body({ weeklyAttention: goals.map(apiGoalDays) }));

    expect(await getWeekReview('2026-11-16')).toStrictEqual({
      ok: true,
      data: weekReview({ weeklyAttention: goals }),
    });
  });

  const item = (patch: object) => ({ weeklyAttention: [{ ...apiGoalDays(), ...patch }] });
  const sunday = (patch: object) =>
    item({ days: weekDays().map((day, index) => (index === 6 ? { ...day, ...patch } : day)) });

  it.each([
    ['no weeklyAttention', { weeklyAttention: undefined }],
    ['weeklyAttention that is no array', { weeklyAttention: {} }],
    ['an item that is null', { weeklyAttention: [null] }],
    ['an item without name', item({ name: undefined })],
    ['an item without project', item({ project: undefined })],
    ['an item without days', item({ days: undefined })],
    ['six days', item({ days: weekDays().slice(1) })],
    ['eight days', item({ days: [...weekDays(), { date: '2026-11-23', minutes: 0 }] })],
    ['a date of another shape', sunday({ date: '22.11.2026' })],
    ['negative minutes', sunday({ minutes: -1 })],
    ['a fraction of a minute', sunday({ minutes: 1.5 })],
    ['minutes as a string', sunday({ minutes: '5' })],
  ])('answers unexpected for %s (AC-5)', async (_name, extra) => {
    answer(body(extra));

    expect(await getWeekReview('2026-11-16')).toEqual({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });
});
