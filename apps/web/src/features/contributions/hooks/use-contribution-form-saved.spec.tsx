// The form hands the entry the api saved to the owner of the list; a probe stands for the line.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddContribution } from '../components/add-contribution';
import { AddContributionDialog } from '../components/contribution-form-gate/add-contribution-dialog';
import { AddContributionTrigger } from '../components/add-contribution-trigger';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import {
  bff,
  chooseGoal,
  FORM,
  GOAL_RUN,
  hoursField,
  minutesField,
  opener,
  routeBff,
  submitButton,
  type Harness,
} from '@/test/contribution-form-harness';
import { useSavedContribution } from './use-saved-contribution';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const SAVED = {
  id: 'c-1',
  date: '2026-12-03',
  goalId: GOAL_RUN,
  projectId: 'p-1',
  weekStart: '2026-11-30',
  weekEnd: '2026-12-06',
};

function Probe() {
  const { stamp } = useSavedContribution();
  return <output data-testid="stamp">{JSON.stringify(stamp)}</output>;
}

const stampOf = () => JSON.parse(screen.getByTestId('stamp').textContent ?? 'null') as unknown;

async function saveWith(response: Response) {
  routeBff(fetchMock, { post: () => response });
  window.history.replaceState({}, '', '/en/contributions?goalId=g1');
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <AddContribution dialog={<AddContributionDialog form={FORM} />}>
            <main>
              <h1 tabIndex={-1}>Contributions</h1>
              <AddContributionTrigger />
              <Probe />
            </main>
          </AddContribution>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  const harness = { user } as Harness;
  await user.click(opener());
  await chooseGoal(harness, 'Run');
  await user.type(hoursField(), '1');
  await user.type(minutesField(), '30');
  await user.click(submitButton());
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

describe('a valid submit reports the saved entry (US-04-19-web AC-1, AC-2, AC-4)', () => {
  it.each([201, 200])(
    'reports the date, Goal, Project and week of a %d with the page URL it was made on (AC-1, AC-4)',
    async (status) => {
      await saveWith(bff(status, SAVED));

      expect(stampOf()).toEqual({
        entry: {
          date: SAVED.date,
          goalId: GOAL_RUN,
          projectId: 'p-1',
          week: { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
        },
        pathname: '/en/contributions',
        search: 'goalId=g1',
      });
    },
  );

  it('reports the entry without a week when the answer has none (AC-1)', async () => {
    await saveWith(
      bff(201, {
        id: SAVED.id,
        date: SAVED.date,
        goalId: SAVED.goalId,
        projectId: SAVED.projectId,
      }),
    );

    expect(stampOf()).toMatchObject({ entry: { date: SAVED.date, week: null } });
  });

  it('reports nothing for an answer of the old shape, the save stands and the dialog closed (AC-1)', async () => {
    await saveWith(bff(201, { id: 'c-1' }));

    expect(stampOf()).toBeNull();
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it('returns the focus to the opener after a save (AC-4)', async () => {
    await saveWith(bff(201, SAVED));

    await waitFor(() => expect(opener()).toHaveFocus());
  });
});
