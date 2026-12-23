import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { dialog, opener, routeBff } from '@/test/contribution-form-harness';
import { GOAL_FORM } from '@/test/goal-contribution-harness';
import { AddContributionTrigger } from '../add-contribution-trigger';
import { GoalAddContribution } from './goal-add-contribution';
import { GoalContributionDialog } from './goal-contribution-dialog';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  routeBff(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GoalAddContribution on a page left and shown again (US-07-04-web AC-4)', () => {
  it('closes an unchanged dialog when the page is hidden; the button opens it again (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const ui = (mode: 'visible' | 'hidden') => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <Activity mode={mode}>
              <GoalAddContribution>
                <main>
                  <h1 tabIndex={-1}>Goal Details</h1>
                  <AddContributionTrigger variant="outline" />
                  <GoalContributionDialog form={GOAL_FORM} />
                </main>
              </GoalAddContribution>
            </Activity>
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>
    );
    const view = render(ui('visible'));
    await user.click(opener());
    expect(dialog()).toBeVisible();

    view.rerender(ui('hidden'));
    view.rerender(ui('visible'));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(opener());
    expect(dialog()).toBeVisible();
  });
});
