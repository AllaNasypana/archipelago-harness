import { act, render } from '@testing-library/react';
import { Activity, useLayoutEffect } from 'react';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { goOffline, resetOnline } from '@/test/offline';
import type { DashboardRead } from '../types';
import { showDashboard } from '../utils/dashboard-read-store';
import { useDashboardRead } from './use-dashboard-read';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

let entries = 0;
let answers = 0;
const good = (): DashboardRead => ({
  id: `hook-${(answers += 1)}`,
  week: { weekStart: '2026-11-23', snapshot: `s${answers}` },
});
const failed = (): DashboardRead => ({ id: `hook-${(answers += 1)}`, week: null });

/** Names the entry, as the notice of the page does. */
function Entry({ id }: { id: string }) {
  useLayoutEffect(() => showDashboard(id, 'current'), [id]);
  return null;
}
function Reader({ read }: { read: DashboardRead }) {
  useDashboardRead(read);
  return null;
}

function renderPage(first = good()) {
  const entry = `hook-entry-${(entries += 1)}`;
  const page = (read: DashboardRead, mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <Entry id={entry} />
      <Reader read={read} />
    </Activity>
  );
  let shown = first;
  const view = render(page(shown, 'visible'));
  return {
    answer: async (read: DashboardRead) => {
      shown = read;
      await act(async () => view.rerender(page(shown, 'visible')));
    },
    hide: () => act(async () => view.rerender(page(shown, 'hidden'))),
    show: () => act(async () => view.rerender(page(shown, 'visible'))),
  };
}
const save = () => act(async () => reportDashboardSave());

beforeEach(() => refresh.mockReset());
afterEach(resetOnline);

describe('useDashboardRead: the re-read of an outdated read (US-07-08-web AC-1)', () => {
  it('asks for nothing for a fresh read, good or failed', async () => {
    const page = renderPage();

    await page.answer(failed());
    await page.answer(good());

    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once on the return to a page left before the save (AC-1)', async () => {
    const page = renderPage();
    await page.hide();
    await save();
    expect(refresh).not.toHaveBeenCalled();

    await page.show();

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a good', good],
    ['a failed', failed],
  ])(
    'refreshes for a save while visible, and once more for %s answer asked before it',
    async (_name, answer) => {
      const page = renderPage();
      await save();
      expect(refresh).toHaveBeenCalledTimes(1);

      await page.answer(answer());
      expect(refresh).toHaveBeenCalledTimes(2);
      await page.answer(good());

      expect(refresh).toHaveBeenCalledTimes(2);
    },
  );

  it('asks for nothing while offline', async () => {
    renderPage();
    goOffline();

    await save();

    expect(refresh).not.toHaveBeenCalled();
  });
});
