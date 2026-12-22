import { render, screen } from '@testing-library/react';
import { redirect } from 'next/navigation';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { ProjectLoadError } from '@/features/projects';
import { requireWizardProject } from '../../utils/require-wizard-project';
import { FirstProjectStep } from './first-project-step';
import { FirstProjectStepGate } from './index';
import { ReviewProjectStep } from './review-project-step';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/projects', () => ({ ProjectLoadError: () => null }));
vi.mock('../../utils/require-wizard-project', () => ({ requireWizardProject: vi.fn() }));
vi.mock('./first-project-step', () => ({
  FirstProjectStep: () => <div data-testid="create-step" />,
}));
vi.mock('./review-project-step', () => ({
  ReviewProjectStep: () => <div data-testid="review-step" />,
}));

type Query = Record<string, string | string[] | undefined>;
const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: null,
  priority: 'P1',
  status: 'active',
  version: 2,
} as const;
const read = vi.mocked(requireWizardProject);

const TEXTS = {
  en: {
    createHeading: 'Create your first project',
    reviewHeading: 'Review your first project',
    reviewSubtitle: 'Your project is saved. Change anything you need, then continue.',
  },
  uk: {
    createHeading: 'Створіть свій перший проєкт',
    reviewHeading: 'Перегляньте свій перший проєкт',
    reviewSubtitle: 'Ваш проєкт збережено. Змініть, що потрібно, і продовжуйте.',
  },
} as const;

const gate = (locale: 'en' | 'uk', query: Query) =>
  FirstProjectStepGate({ locale, searchParams: Promise.resolve(query) });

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
  read.mockReset().mockResolvedValue(project);
  vi.mocked(redirect).mockClear();
});

describe.each(['en', 'uk'] as const)('FirstProjectStepGate in %s (US-06-14-web)', (locale) => {
  const t = TEXTS[locale];

  it('with no project, renders the create heading and the create step without a read (AC-7)', async () => {
    render(await gate(locale, {}));

    expect(screen.getByRole('heading', { level: 1, name: t.createHeading })).toHaveClass(
      'page-title',
    );
    expect(screen.getByTestId('create-step')).toBeInTheDocument();
    expect(screen.queryByTestId('review-step')).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });

  it.each([
    ['an empty project', { project: '' }],
    ['a repeated project', { project: ['a', 'b'] }],
  ])('replaces the URL with the Dashboard for %s (AC-7)', async (_name, query) => {
    await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
    expect(read).not.toHaveBeenCalled();
  });

  it('with an id, reads that Project and renders the review heading, subtitle and step keyed by the id (AC-4)', async () => {
    const element = await gate(locale, { project: 'p-1' });
    render(element);

    expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'p-1');
    expect(screen.getByRole('heading', { level: 1, name: t.reviewHeading })).toHaveClass(
      'page-title',
    );
    expect(screen.getByText(t.reviewSubtitle)).toHaveClass('page-subtitle');
    expect(screen.queryByRole('heading', { name: t.createHeading })).toBeNull();
    const [review] = find(element, ReviewProjectStep);
    expect(review?.key).toBe('p-1');
    expect(review?.props).toMatchObject({ project });
    expect(find(element, FirstProjectStep)).toHaveLength(0);
  });

  it.each([
    ['a goal id', { project: 'p-1', goal: 'g-1' }, 'g-1'],
    ['an empty goal, dropped', { project: 'p-1', goal: '' }, undefined],
    ['a repeated goal, dropped', { project: 'p-1', goal: ['g-1', 'g-2'] }, undefined],
  ])(
    'passes the goal of the URL to the review step for %s (US-06-15-web AC-7)',
    async (_name, query, goalId) => {
      const element = await gate(locale, query);

      const [review] = find(element, ReviewProjectStep);
      expect(review?.props).toMatchObject({ project });
      expect((review?.props as { goalId?: string }).goalId).toBe(goalId);
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it('renders the project Load error when the read fails (AC-7)', async () => {
    read.mockResolvedValue(null);

    const element = await gate(locale, { project: 'p-1' });

    expect(
      find(element, ProjectLoadError).length + (element.type === ProjectLoadError ? 1 : 0),
    ).toBe(1);
    expect(find(element, ReviewProjectStep)).toHaveLength(0);
  });
});
