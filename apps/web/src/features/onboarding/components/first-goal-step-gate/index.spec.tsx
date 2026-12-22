import { render, screen } from '@testing-library/react';
import { redirect } from 'next/navigation';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { CreateGoalLoadError, requireActiveProjects, requireToday } from '@/features/goals';
import type { GoalRead } from '@/lib/api/get-goal';
import { requireWizardGoal } from '../../utils/require-wizard-goal';
import { WizardLoadError } from '../wizard-load-error';
import { FirstGoalStep } from './first-goal-step';
import { FirstGoalStepGate } from './index';
import { ReviewGoalStep } from './review-goal-step';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/goals', () => ({
  requireActiveProjects: vi.fn(),
  requireToday: vi.fn(),
  CreateGoalLoadError: () => null,
}));
vi.mock('../../utils/require-wizard-goal', () => ({ requireWizardGoal: vi.fn() }));
vi.mock('../wizard-load-error', () => ({ WizardLoadError: () => null }));
vi.mock('./first-goal-step', () => ({
  FirstGoalStep: () => <div data-testid="create-step" />,
}));
vi.mock('./review-goal-step', () => ({
  ReviewGoalStep: () => <div data-testid="review-step" />,
}));

type Query = Record<string, string | string[] | undefined>;
const projects = [
  { id: 'p-1', name: 'Health Plan' },
  { id: 'p-2', name: 'Career' },
];
const goal: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: null,
  version: 2,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const TODAY = '2026-11-28';
const readProjects = vi.mocked(requireActiveProjects);
const readToday = vi.mocked(requireToday);
const readGoal = vi.mocked(requireWizardGoal);

const TEXTS = {
  en: {
    createHeading: 'Set your first goal',
    createSubtitle: 'A goal gives your project a clear direction and a measurable outcome.',
    reviewHeading: 'Review your first goal',
    reviewSubtitle: 'Your goal is saved. Change anything you need, then continue.',
    loadError: { title: "Couldn't load the goal", text: 'Check your connection and try again.' },
  },
  uk: {
    createHeading: 'Поставте свою першу ціль',
    createSubtitle: 'Ціль дає проєкту чіткий напрям і вимірюваний результат.',
    reviewHeading: 'Перегляньте свою першу ціль',
    reviewSubtitle: 'Вашу ціль збережено. Змініть, що потрібно, і продовжуйте.',
    loadError: {
      title: 'Не вдалося завантажити ціль',
      text: 'Перевірте зʼєднання та спробуйте ще раз.',
    },
  },
} as const;

const gate = (locale: 'en' | 'uk', query: Query) =>
  FirstGoalStepGate({ locale, searchParams: Promise.resolve(query) });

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
  readProjects.mockReset().mockResolvedValue(projects);
  readToday.mockReset().mockResolvedValue(TODAY);
  readGoal.mockReset().mockResolvedValue(goal);
  vi.mocked(redirect).mockClear();
});

describe.each(['en', 'uk'] as const)(
  'FirstGoalStepGate in %s (US-06-14-web AC-7, US-06-15-web)',
  (locale) => {
    const t = TEXTS[locale];

    it('reads the Active Projects and today for the locale and renders the create step and header for a usable id (AC-1)', async () => {
      const element = await gate(locale, { project: 'p-1' });
      render(element);

      const [create] = find(element, FirstGoalStep);
      expect(create?.key).toBe('p-1');
      expect(create?.props).toMatchObject({ projects, today: TODAY, projectId: 'p-1' });
      expect(readProjects).toHaveBeenCalledExactlyOnceWith(locale);
      expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
      expect(readGoal).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { level: 1, name: t.createHeading })).toHaveClass(
        'page-title',
      );
      expect(screen.getByText(t.createSubtitle)).toHaveClass('page-subtitle');
      expect(screen.getByTestId('create-step')).toBeInTheDocument();
      expect(screen.queryByTestId('review-step')).toBeNull();
    });

    it.each([
      ['a missing project', {}],
      ['an empty project', { project: '' }],
      ['a repeated project', { project: ['p-1', 'p-2'] }],
      ['a missing project with a goal', { goal: 'g-1' }],
      ['an empty project with a goal', { project: '', goal: 'g-1' }],
      ['a missing project with an empty goal', { goal: '' }],
    ])('replaces the URL with the Dashboard for %s, no read (AC-6)', async (_name, query) => {
      await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
      expect(readProjects).not.toHaveBeenCalled();
      expect(readGoal).not.toHaveBeenCalled();
    });

    it.each([
      ['an empty goal', { project: 'p-1', goal: '' }],
      ['a repeated goal', { project: 'p-1', goal: ['g-1', 'g-2'] }],
    ])('replaces the URL with the Dashboard for %s, no read (AC-6)', async (_name, query) => {
      await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
      expect(readProjects).not.toHaveBeenCalled();
      expect(readGoal).not.toHaveBeenCalled();
      expect(readToday).not.toHaveBeenCalled();
    });

    it.each([
      [
        'an id that is not an Active Project (unknown, foreign, malformed or archived)',
        { project: 'p-9' },
      ],
    ])('replaces the URL with the Dashboard for %s (AC-1)', async (_name, query) => {
      await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
    });

    it('replaces the URL with the Dashboard when no Active Project is left (AC-1)', async () => {
      readProjects.mockResolvedValue([]);

      await expect(gate(locale, { project: 'p-1' })).rejects.toThrow('NEXT_REDIRECT');
      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
    });

    it.each([
      ['the projects', () => readProjects.mockResolvedValue(null)],
      ['today', () => readToday.mockResolvedValue(null)],
    ])('renders the create Load error when %s could not be read (AC-1)', async (_name, arrange) => {
      arrange();

      const element = await gate(locale, { project: 'p-1' });

      expect(find(element, CreateGoalLoadError)).toHaveLength(1);
      expect(find(element, FirstGoalStep)).toHaveLength(0);
      expect(redirect).not.toHaveBeenCalled();
    });

    it('with a goal id, reads that Goal and today, not the Active Projects, and renders the review step (AC-5)', async () => {
      const element = await gate(locale, { project: 'p-1', goal: 'g-1' });
      render(element);

      expect(readGoal).toHaveBeenCalledExactlyOnceWith(locale, 'g-1', 'p-1');
      expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
      expect(readProjects).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
      const [review] = find(element, ReviewGoalStep);
      expect(review?.props).toMatchObject({ goal, today: TODAY });
      expect(find(element, FirstGoalStep)).toHaveLength(0);
      expect(screen.getByRole('heading', { level: 1, name: t.reviewHeading })).toHaveClass(
        'page-title',
      );
      expect(screen.getByText(t.reviewSubtitle)).toHaveClass('page-subtitle');
      expect(screen.queryByRole('heading', { name: t.createHeading })).toBeNull();
      expect(screen.queryByText(t.createSubtitle)).toBeNull();
    });

    it.each([
      ['the Goal', () => readGoal.mockResolvedValue(null)],
      ['today', () => readToday.mockResolvedValue(null)],
    ])(
      'renders the Load error with the goal texts when %s could not be read (AC-5)',
      async (_name, arrange) => {
        arrange();

        const element = await gate(locale, { project: 'p-1', goal: 'g-1' });

        const [error] = find(element, WizardLoadError);
        expect(error?.props).toMatchObject({ text: t.loadError });
        expect(find(element, ReviewGoalStep)).toHaveLength(0);
        expect(redirect).not.toHaveBeenCalled();
      },
    );
  },
);
