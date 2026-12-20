import { redirect } from 'next/navigation';
import type { ReactElement } from 'react';
import { CreateGoalLoadError, requireActiveProjects, requireToday } from '@/features/goals';
import { FirstGoalStep } from './first-goal-step';
import { FirstGoalStepGate } from './index';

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
vi.mock('./first-goal-step', () => ({ FirstGoalStep: () => null }));

type Query = Record<string, string | string[] | undefined>;
const projects = [
  { id: 'p-1', name: 'Health Plan' },
  { id: 'p-2', name: 'Career' },
];
const TODAY = '2026-11-28';
const readProjects = vi.mocked(requireActiveProjects);
const readToday = vi.mocked(requireToday);

const gate = (locale: 'en' | 'uk', query: Query) =>
  FirstGoalStepGate({ locale, searchParams: Promise.resolve(query) }) as Promise<
    ReactElement<Record<string, unknown>>
  >;

beforeEach(() => {
  readProjects.mockReset().mockResolvedValue(projects);
  readToday.mockReset().mockResolvedValue(TODAY);
  vi.mocked(redirect).mockClear();
});

describe.each(['en', 'uk'] as const)('FirstGoalStepGate in %s (US-06-14-web AC-7)', (locale) => {
  it('reads the Active Projects and today for the locale and renders the step for a usable id (AC-1)', async () => {
    const element = await gate(locale, { project: 'p-1' });

    expect(element.type).toBe(FirstGoalStep);
    expect(element.key).toBe('p-1');
    expect(element.props).toMatchObject({ projects, today: TODAY, projectId: 'p-1' });
    expect(readProjects).toHaveBeenCalledExactlyOnceWith(locale);
    expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing project', {}],
    ['an empty project', { project: '' }],
    ['a repeated project', { project: ['p-1', 'p-2'] }],
    [
      'an id that is not an Active Project (unknown, foreign, malformed or archived)',
      { project: 'p-9' },
    ],
  ])('replaces the URL with the Dashboard for %s (AC-7)', async (_name, query) => {
    await expect(gate(locale, query)).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it('replaces the URL with the Dashboard when no Active Project is left (AC-7)', async () => {
    readProjects.mockResolvedValue([]);

    await expect(gate(locale, { project: 'p-1' })).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each([
    ['the projects', () => readProjects.mockResolvedValue(null)],
    ['today', () => readToday.mockResolvedValue(null)],
  ])('renders the Load error when %s could not be read (AC-7)', async (_name, arrange) => {
    arrange();

    const element = await gate(locale, { project: 'p-1' });

    expect(element.type).toBe(CreateGoalLoadError);
    expect(redirect).not.toHaveBeenCalled();
  });
});
