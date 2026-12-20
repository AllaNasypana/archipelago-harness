import { redirect } from 'next/navigation';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { requireEligibleGoals, requireWeeklyPlan } from '@/features/focus';
import { requireTodayWeek } from '@/features/goals';
import { weeklyPlan } from '@/test/fixtures/weekly-plan';
import { WizardLoadError } from '../wizard-load-error';
import { WeeklyFocusStepGate } from './index';
import { WeeklyFocusStep } from './weekly-focus-step';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/focus', () => ({ requireWeeklyPlan: vi.fn(), requireEligibleGoals: vi.fn() }));
vi.mock('@/features/goals', () => ({ requireTodayWeek: vi.fn() }));
vi.mock('../wizard-load-error', () => ({ WizardLoadError: () => null }));
vi.mock('./weekly-focus-step', () => ({ WeeklyFocusStep: () => null }));

type Query = Record<string, string | string[] | undefined>;
const WEEK = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const eligible = [
  { goalId: 'g-1', name: 'Run a marathon', projectName: 'Health Plan', projectId: 'p-1' },
  { goalId: 'g-2', name: 'Read books', projectName: 'Career', projectId: 'p-2' },
];
const readWeek = vi.mocked(requireTodayWeek);
const readPlan = vi.mocked(requireWeeklyPlan);
const readGoals = vi.mocked(requireEligibleGoals);
const QUERY = { project: 'p-1', goal: 'g-1' };

const LOAD_ERROR = {
  en: { title: "Couldn't load the weekly plan", text: 'Check your connection and try again.' },
  uk: {
    title: 'Не вдалося завантажити тижневий план',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
  },
} as const;

const gate = (locale: 'en' | 'uk', query: Query = QUERY) =>
  WeeklyFocusStepGate({ locale, searchParams: Promise.resolve(query) }) as Promise<
    ReactElement<Record<string, unknown>>
  >;

function find(
  node: ReactNode,
  type: unknown,
  found: ReactElement<{ children?: ReactNode }>[] = [],
) {
  if (!isValidElement<{ children?: ReactNode }>(node)) return found;
  if (node.type === type) found.push(node);
  for (const child of [node.props.children].flat()) find(child, type, found);
  return found;
}

beforeEach(() => {
  readWeek.mockReset().mockResolvedValue(WEEK);
  readPlan.mockReset().mockResolvedValue(weeklyPlan({ plan: null }));
  readGoals.mockReset().mockResolvedValue(eligible);
  vi.mocked(redirect).mockClear();
});

describe.each(['en', 'uk'] as const)('WeeklyFocusStepGate in %s (US-06-15-web AC-1)', (locale) => {
  it('reads the week, the plan of that week and the eligible Goals and renders the step for the Goal (AC-1)', async () => {
    const element = await gate(locale);

    expect(readWeek).toHaveBeenCalledExactlyOnceWith(locale);
    expect(readPlan).toHaveBeenCalledExactlyOnceWith(locale, WEEK.weekStart);
    expect(readGoals).toHaveBeenCalledExactlyOnceWith(locale);
    expect(redirect).not.toHaveBeenCalled();
    const [step] = find(element, WeeklyFocusStep);
    expect(step?.props).toMatchObject({
      week: { weekStart: WEEK.weekStart, weekEnd: WEEK.weekEnd },
      eligibleGoals: eligible,
      goal: eligible[0],
    });
  });

  it.each([
    ['a missing project', { goal: 'g-1' }],
    ['an empty project', { project: '', goal: 'g-1' }],
    ['a repeated project', { project: ['p-1', 'p-2'], goal: 'g-1' }],
    ['a missing goal', { project: 'p-1' }],
    ['an empty goal', { project: 'p-1', goal: '' }],
    ['a repeated goal', { project: 'p-1', goal: ['g-1', 'g-2'] }],
    ['no query', {}],
  ])('replaces the URL with the Dashboard for %s, with no read (AC-1)', async (_name, query) => {
    await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
    expect(readWeek).not.toHaveBeenCalled();
    expect(readPlan).not.toHaveBeenCalled();
    expect(readGoals).not.toHaveBeenCalled();
  });

  it('replaces the URL with the Dashboard when the week already has a plan (AC-1)', async () => {
    readPlan.mockResolvedValue(weeklyPlan());

    await expect(gate(locale)).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each([
    ['a Goal that is not eligible', { project: 'p-1', goal: 'g-9' }],
    ['a Goal of another Project', { project: 'p-2', goal: 'g-1' }],
  ])('replaces the URL with the Dashboard for %s (AC-1)', async (_name, query) => {
    await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it('replaces the URL with the Dashboard when no Goal is eligible (AC-1)', async () => {
    readGoals.mockResolvedValue([]);

    await expect(gate(locale)).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each([
    ['today', () => readWeek.mockResolvedValue(null)],
    ['the plan', () => readPlan.mockResolvedValue(null)],
    ['the eligible Goals', () => readGoals.mockResolvedValue(null)],
  ])(
    'renders the Load error with the weekly plan texts when %s could not be read (AC-1)',
    async (_name, arrange) => {
      arrange();

      const element = await gate(locale);

      const [error] = find(element, WizardLoadError);
      expect(error?.props).toMatchObject({ text: LOAD_ERROR[locale] });
      expect(find(element, WeeklyFocusStep)).toHaveLength(0);
      expect(redirect).not.toHaveBeenCalled();
    },
  );
});
