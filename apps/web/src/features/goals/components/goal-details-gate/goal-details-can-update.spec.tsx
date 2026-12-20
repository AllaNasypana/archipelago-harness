import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { GoalRead } from '@/lib/api/get-goal';
import { TestProviders } from '@/test/render-with-i18n';
import type { UpdateProgressGoal } from '../../types';
import { GoalDetails } from './goal-details';

const seen: UpdateProgressGoal[] = [];
vi.mock('./update-progress-dialog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./update-progress-dialog')>();
  return {
    UpdateProgressDialog: (props: ComponentProps<typeof actual.UpdateProgressDialog>) => {
      seen.push(props.goal);
      return <actual.UpdateProgressDialog {...props} />;
    },
  };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const active: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 72,
  deadline: null,
  overdue: false,
  archivedWithProject: false,
  version: 2,
  project: { id: 'p-7', name: 'Health Plan', archived: false },
};

beforeEach(() => {
  seen.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ items: [], nextCursor: null, totalCount: 0 }), {
          status: 200,
        }),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GoalDetails canUpdate for the Update Progress dialog (US-05-03-web AC-3)', () => {
  it.each([
    ['an active Goal of an active Project', active, true],
    ['a completed Goal', { ...active, status: 'completed' as const }, false],
    ['an archived Goal', { ...active, archived: true }, false],
    [
      'a Goal of an archived Project',
      { ...active, project: { ...active.project, archived: true } },
      false,
    ],
  ])('passes canUpdate for %s', (_name, goal, canUpdate) => {
    render(
      <TestProviders>
        <QueryClientProvider client={new QueryClient()}>
          <GoalDetails locale="en" goal={goal} contributions={null} />
        </QueryClientProvider>
      </TestProviders>,
    );

    expect(seen.at(-1)).toMatchObject({
      id: 'g-1',
      name: 'Run a marathon',
      projectName: 'Health Plan',
      progress: 72,
      version: 2,
      canUpdate,
    });
  });
});
