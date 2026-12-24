import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, Fragment, type ReactElement } from 'react';
import { toast } from 'sonner';
import { requireEligibleGoals } from '@/features/focus';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { dashboardVersion, dashboardWeek, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { TestProviders } from '@/test/render-with-i18n';
import { requireDashboard } from '../../utils/require-dashboard';
import { requireNextStep } from '../../utils/require-next-step';
import { UpdatedNotice } from '../updated-notice';
import { DashboardGate } from './index';

const router = vi.hoisted(() => ({ bfcacheId: '', period: null as string | null }));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ bfcacheId: router.bfcacheId, refresh, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(router.period ? { period: router.period } : {}),
}));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));
vi.mock('../../utils/require-next-step', () => ({ requireNextStep: vi.fn() }));
vi.mock('@/features/focus', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/focus')>()),
  requireEligibleGoals: vi.fn(),
}));

const read = vi.mocked(requireDashboard);
const eligible = vi.mocked(requireEligibleGoals);
const nextStep = vi.mocked(requireNextStep);

const LINE = 'Updated. The values include your latest changes.';
const LOAD_ERROR = 'The dashboard could not be loaded';

let ids = 0;
let weeks = 0;
/** A Monday and its Sunday that no other case uses. */
function newWeek() {
  weeks += 1;
  const day = (offset: number) =>
    new Date(Date.UTC(2027, 0, 4 + weeks * 7 + offset)).toISOString().slice(0, 10);
  return { weekStart: day(0), weekEnd: day(6) };
}
let week = newWeek();
const entry = () => (router.bfcacheId = `rereads-entry-${(ids += 1)}`);
/** 20 h 30 min tracked unless patched. */
const weekOf = (patch: Partial<DashboardWeek> = {}) => dashboardWeek({ ...week, ...patch });
const later = (patch: Partial<DashboardWeek> = {}) => weekOf({ trackedMinutes: 1290, ...patch });
/** A Current Week without a plan or time: without its next step the body is a failed read. */
const idle = (patch: Partial<DashboardWeek> = {}) =>
  weekOf({ trackedMinutes: 0, current: null, ...patch });

/** One answer of the body's gate; the same element again is the router restoring that answer. */
async function bodyOf(next: DashboardWeek | null): Promise<ReactElement> {
  read.mockResolvedValue(next);
  const searchParams = Promise.resolve(router.period ? { period: router.period } : {});
  return <>{await DashboardGate({ locale: 'en', searchParams })}</>;
}
const page = (body: ReactElement, mode: 'visible' | 'hidden') => (
  <TestProviders>
    <Activity mode={mode}>
      <UpdatedNotice />
      <Fragment key={router.period ?? 'current'}>{body}</Fragment>
    </Activity>
  </TestProviders>
);
async function open(first: DashboardWeek | null) {
  let body = await bodyOf(first);
  const view = render(page(body, 'visible'));
  const draw = (mode: 'visible' | 'hidden') => act(async () => view.rerender(page(body, mode)));
  return {
    body: () => body,
    unmount: () => act(async () => view.unmount()),
    answer: async (next: DashboardWeek | null) => {
      body = await bodyOf(next);
      await draw('visible');
      return body;
    },
    restore: async (saved: ReactElement) => {
      body = saved;
      await draw('visible');
    },
    hide: () => draw('hidden'),
  };
}
const save = () => act(async () => reportDashboardSave());
const advance = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
/** The week shown, the page left, a save, and a new entry: the return by a link. */
async function leaveAndSave() {
  const before = await open(weekOf());
  await before.unmount();
  await save();
  entry();
}

const line = () => screen.getByRole('status').textContent;
const tracked = () =>
  within(screen.getByRole('region', { name: 'Summary' })).getAllByRole('definition')[0]!
    .textContent;
function expectLoadError() {
  expect(screen.getByRole('heading', { level: 2, name: LOAD_ERROR })).toBeVisible();
  expect(screen.queryByRole('region', { name: 'Summary' })).toBeNull();
  expect(toast.getToasts()).toHaveLength(0);
}
function expectValues(value: string) {
  expect(tracked()).toBe(value);
  expect(screen.queryByRole('heading', { name: LOAD_ERROR })).toBeNull();
  expect(toast.getToasts()).toHaveLength(0);
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  read.mockReset();
  eligible.mockReset().mockResolvedValue([]);
  nextStep.mockReset().mockResolvedValue({ kind: 'plan' });
  refresh.mockReset();
  router.period = null;
  week = newWeek();
  entry();
});
afterEach(() => vi.useRealTimers());

describe('the body after a save whose read fails (US-07-08-web AC-5)', () => {
  it('shows the Load error with no line and no toast, then Try again brings values and line', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await leaveAndSave();
    const view = await open(null);

    expectLoadError();
    expect(line()).toBe('');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    await view.answer(later());

    expectValues('21 h 30 min');
    expect(line()).toBe(LINE);
  });
});

describe('the body on a failed background re-read (US-07-08-web AC-6)', () => {
  it('stays as shown, the Original choice included', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const two = weekOf({
      original: dashboardVersion({ version: 1 }),
      current: dashboardVersion({ version: 2 }),
    });
    const view = await open(two);
    await user.click(screen.getByRole('button', { name: 'Original Plan v1' }));

    await view.answer(null);

    expectValues('20 h 30 min');
    expect(screen.getByRole('button', { name: 'Original Plan v1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('stays after a hide and a show of the same read', async () => {
    const view = await open(weekOf());
    const shown = view.body();
    await view.hide();
    await view.restore(shown);

    await view.answer(null);

    expectValues('20 h 30 min');
  });

  it('is the Load error for a new failed answer after a hide', async () => {
    const view = await open(weekOf());
    await view.hide();

    await view.answer(null);

    expectLoadError();
  });

  it('is the Load error for a covered failed answer the router restores', async () => {
    const view = await open(weekOf());
    const covered = await view.answer(null);
    expectValues('20 h 30 min');
    await view.hide();

    await view.restore(covered);

    expectLoadError();
  });

  it('is the Load error for a failed read in the other period', async () => {
    const view = await open(weekOf());

    router.period = 'previous';
    await view.answer(null);

    expectLoadError();
  });
});

describe('the body when only the next-step read fails (US-07-08-web AC-5, AC-6)', () => {
  beforeEach(() => nextStep.mockResolvedValue(null));

  it('keeps the earlier body when nothing is outdated', async () => {
    const view = await open(weekOf());

    await view.answer(idle());

    expectValues('20 h 30 min');
  });

  it('is the Load error after a save, which stays unused', async () => {
    const view = await open(weekOf());
    await save();

    await view.answer(idle());
    expectLoadError();
    expect(line()).toBe('');
    await view.answer(later());

    expect(line()).toBe(LINE);
  });

  it('is the Load error for another week, also after a read that then fails whole', async () => {
    const view = await open(weekOf());

    await view.answer(idle(newWeek()));
    expectLoadError();
    await view.answer(null);

    expectLoadError();
  });

  it('shows the values without the link and the line once when time is recorded', async () => {
    await leaveAndSave();
    const view = await open(later({ current: null }));

    expectValues('21 h 30 min');
    expect(screen.queryByRole('link', { name: 'Create Weekly Plan' })).toBeNull();
    expect(line()).toBe(LINE);
    await advance(5000);
    await view.answer(weekOf({ trackedMinutes: 1350, current: null }));

    expect(line()).toBe('');
  });
});

describe('the body when only the eligible Goals fail (US-07-08-web AC-6)', () => {
  it('shows the values without the link and the line once', async () => {
    eligible.mockResolvedValue(null);
    const missing = noTimeVersion({ insights: [{ kind: 'missing_activity' }] });
    const still = () => weekOf({ trackedMinutes: 0, current: missing });
    await leaveAndSave();
    const view = await open(still());

    expectValues('0 min');
    expect(screen.queryByRole('link', { name: 'Add Contribution' })).toBeNull();
    expect(line()).toBe(LINE);
    await advance(5000);
    await view.answer(later());

    expect(line()).toBe('');
  });
});
