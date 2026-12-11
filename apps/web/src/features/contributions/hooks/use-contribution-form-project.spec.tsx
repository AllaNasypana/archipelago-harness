// The Project is hook state, not a form field: its rules are driven through the hook itself, because
// two of them cannot be reached by a click (choosing the Project already chosen fires no change).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useController } from 'react-hook-form';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { FormDialogContext } from '@/providers/form-dialog-context';
import {
  bff,
  FORM,
  FORM_SHARED,
  GOAL_READ,
  GOAL_RUN,
  GOAL_SWIM,
  PROJECT_CAREER,
  PROJECT_HEALTH,
  routeBff,
} from '@/test/contribution-form-harness';
import type { ContributionFormData } from '../types';
import { useContributionForm } from './use-contribution-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const dialogValue = {
  isOpen: true,
  close: vi.fn(),
  openerRef: { current: null },
  handleOpenChange: vi.fn(),
  rememberOpener: vi.fn(),
  forgetOpener: vi.fn(),
};

function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <FormDialogContext.Provider value={dialogValue}>{children}</FormDialogContext.Provider>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
}

/** The hook with the two react-hook-form controllers the markup would register. */
function useUnderTest(data: ContributionFormData | null) {
  const state = useContributionForm(data);
  const goal = useController({ name: 'goalId', control: state.control });
  const hours = useController({ name: 'hours', control: state.control });
  return {
    state,
    chooseGoal: (id: string) => {
      state.handleGoalChange?.(id, (value) => void goal.field.onChange(value));
    },
    typeHours: (value: string) => {
      void hours.field.onChange(value);
    },
  };
}
const setup = (data: ContributionFormData | null = FORM_SHARED) => {
  const view = renderHook(({ form }) => useUnderTest(form), {
    wrapper: Wrapper,
    initialProps: { form: data },
  });
  return view;
};
const goalIds = (view: ReturnType<typeof setup>) =>
  view.result.current.state.goals?.map((g) => g.id);

beforeEach(() => {
  fetchMock.mockReset();
  routeBff(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useContributionForm Project (US-04-23-web AC-1 to AC-5)', () => {
  it('opens with no Project chosen and every offered Goal, in order (AC-1)', () => {
    const view = setup();

    expect(view.result.current.state.projectId).toBe('');
    expect(view.result.current.state.projects).toEqual(FORM_SHARED.projects);
    expect(goalIds(view)).toEqual([GOAL_RUN, GOAL_READ, GOAL_SWIM]);
  });

  it('narrows the returned Goals to the chosen Project, keeping their order (AC-2)', () => {
    const view = setup();

    act(() => view.result.current.state.handleProjectChange?.(PROJECT_HEALTH));

    expect(view.result.current.state.projectId).toBe(PROJECT_HEALTH);
    expect(goalIds(view)).toEqual([GOAL_RUN, GOAL_SWIM]);
  });

  it('fills the Project from a Goal chosen while none is chosen (AC-3)', () => {
    const view = setup();

    act(() => view.result.current.chooseGoal(GOAL_SWIM));

    expect(view.result.current.state.projectId).toBe(PROJECT_HEALTH);
    expect(view.result.current.state.goalId).toBe(GOAL_SWIM);
    expect(goalIds(view)).toEqual([GOAL_RUN, GOAL_SWIM]);
  });

  it('keeps the Goal when the Project chosen is its own (AC-4)', () => {
    const view = setup();
    act(() => view.result.current.chooseGoal(GOAL_RUN));

    act(() => view.result.current.state.handleProjectChange?.(PROJECT_HEALTH));

    expect(view.result.current.state.goalId).toBe(GOAL_RUN);
    expect(view.result.current.state.projectId).toBe(PROJECT_HEALTH);
  });

  it('drops a Project the re-read no longer offers and offers every Goal again (AC-5)', () => {
    const view = setup();
    act(() => view.result.current.state.handleProjectChange?.(PROJECT_HEALTH));

    view.rerender({
      form: { ...FORM, goals: [FORM.goals[1]!], projects: [FORM.projects[0]!] },
    });

    expect(view.result.current.state.projectId).toBe('');
    expect(goalIds(view)).toEqual([GOAL_READ]);
  });

  it('gives empty Project and Goal lists without data (AC-1)', () => {
    const view = setup(null);

    expect(view.result.current.state.projects).toEqual([]);
    expect(view.result.current.state.goals).toEqual([]);
  });

  it('returns no Project state for a fixed Goal, where the Goal is not chosen (US-04-24-web scope)', () => {
    const { result } = renderHook(
      () =>
        useContributionForm(
          { today: FORM.today, goals: [], projects: [] },
          { fixedGoal: { id: GOAL_RUN, name: 'Run', projectName: 'Health Plan' } },
        ),
      { wrapper: Wrapper },
    );

    expect(result.current.projects).toBeUndefined();
    expect(result.current.projectId).toBeUndefined();
    expect(result.current.handleProjectChange).toBeUndefined();
  });

  it('keeps the Goal and its error when the Project chosen is its own, and drops both for another Project (AC-4)', async () => {
    routeBff(fetchMock, {
      post: () => bff(409, { code: 'goal_archived', fieldErrors: { goalId: ['goal_archived'] } }),
    });
    const view = setup();
    act(() => view.result.current.chooseGoal(GOAL_RUN));
    act(() => view.result.current.typeHours('1'));
    await act(async () => view.result.current.state.onSubmit());
    await waitFor(() => expect(view.result.current.state.fieldErrors.goalId).toBeTruthy());

    act(() => view.result.current.state.handleProjectChange?.(PROJECT_HEALTH));

    expect(view.result.current.state.goalId).toBe(GOAL_RUN);
    expect(view.result.current.state.fieldErrors.goalId).toBeTruthy();

    act(() => view.result.current.state.handleProjectChange?.(PROJECT_CAREER));

    expect(view.result.current.state.goalId).toBe('');
    expect(view.result.current.state.fieldErrors.goalId).toBeUndefined();
    expect(goalIds(view)).toEqual([GOAL_READ]);
  });
});
