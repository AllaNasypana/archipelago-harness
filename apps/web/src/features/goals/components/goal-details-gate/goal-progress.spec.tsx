import { screen, within } from '@testing-library/react';
import type { Goal } from '@/lib/api/get-goal';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalProgress } from './goal-progress';

const goal: Goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 72,
  deadline: null,
  version: 1,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const TEXTS = {
  en: {
    title: 'Progress',
    locked: 'Progress is locked while the goal is completed. Reopen the goal to change it.',
    atMax: 'The goal is at 100%. It stays active until you mark it as completed.',
  },
  uk: {
    title: 'Прогрес',
    locked: 'Прогрес заблоковано, доки ціль виконана. Відкрийте ціль знову, щоб змінити його.',
    atMax: 'Ціль досягла 100%. Вона залишається активною, доки ви не позначите її виконаною.',
  },
} as const;
const section = (name: string) => within(screen.getByRole('region', { name }));

describe('GoalProgress', () => {
  it.each([
    [0, '0%'],
    [72, '72%'],
    [100, '100%'],
  ])(
    'shows %i as %s in a numeric text and a decorative progress element (AC-1, AC-5)',
    (progress, text) => {
      const { container } = renderWithI18n(
        <GoalProgress locale="en" goal={{ ...goal, progress }} />,
      );

      expect(section('Progress').getByText(text)).toHaveClass('numeric');
      const bar = container.querySelector('progress');
      expect(bar).toHaveAttribute('value', String(progress));
      expect(bar).toHaveAttribute('max', '100');
      expect(bar).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
    },
  );

  it.each(['en', 'uk'] as const)('titles the section "Progress" in %s (AC-1, AC-5)', (locale) => {
    renderWithI18n(<GoalProgress locale={locale} goal={goal} />, locale);

    expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
    expect(screen.getByRole('region', { name: TEXTS[locale].title })).toBeVisible();
  });

  it.each(['en', 'uk'] as const)(
    'shows the 100%% hint for an Active Goal at 100 in %s (AC-2)',
    (locale) => {
      renderWithI18n(<GoalProgress locale={locale} goal={{ ...goal, progress: 100 }} />, locale);

      expect(screen.getByText(TEXTS[locale].atMax)).toBeVisible();
      expect(screen.queryByText(TEXTS[locale].locked)).toBeNull();
    },
  );

  it.each([
    ['progress 99', { progress: 99 }],
    ['an archived Goal at 100', { progress: 100, archived: true }],
  ])('shows no hint for %s (AC-2)', (_name, patch) => {
    renderWithI18n(<GoalProgress locale="en" goal={{ ...goal, ...patch }} />);

    expect(screen.queryByText(TEXTS.en.atMax)).toBeNull();
    expect(screen.queryByText(TEXTS.en.locked)).toBeNull();
  });

  it('shows no hint at 100 under an archived Project (AC-2)', () => {
    renderWithI18n(
      <GoalProgress
        locale="en"
        goal={{ ...goal, progress: 100, project: { ...goal.project, archived: true } }}
      />,
    );

    expect(screen.queryByText(TEXTS.en.atMax)).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the locked hint with a lock icon for a Completed Goal in %s (AC-2)',
    (locale) => {
      renderWithI18n(
        <GoalProgress locale={locale} goal={{ ...goal, status: 'completed', progress: 100 }} />,
        locale,
      );

      const hint = screen.getByText(TEXTS[locale].locked);
      expect(hint).toBeVisible();
      expect(hint.parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByText(TEXTS[locale].atMax)).toBeNull();
    },
  );

  it('shows the locked hint for a Completed archived Goal (AC-2)', () => {
    renderWithI18n(
      <GoalProgress locale="en" goal={{ ...goal, status: 'completed', archived: true }} />,
    );

    expect(screen.getByText(TEXTS.en.locked)).toBeVisible();
  });

  it('formats the percentage by locale without computing anything (AC-5, AGENTS.md section 3.2)', () => {
    renderWithI18n(<GoalProgress locale="uk" goal={{ ...goal, progress: 33 }} />, 'uk');

    expect(screen.getByText('33%')).toBeVisible();
  });
});

describe('GoalProgress action slot (US-05-02-web AC-1)', () => {
  it('puts the action in the heading row beside the h2 and keeps the section named "Progress"', () => {
    renderWithI18n(
      <GoalProgress locale="en" goal={goal} action={<button type="button">Do it</button>} />,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Progress' });
    const button = within(screen.getByRole('region', { name: 'Progress' })).getByRole('button', {
      name: 'Do it',
    });
    expect(heading.parentElement).toHaveClass('section-heading-row');
    expect(heading.parentElement).toContainElement(button);
  });

  it('shows no button and no empty action wrapper without an action', () => {
    renderWithI18n(<GoalProgress locale="en" goal={goal} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Progress' }).parentElement).toHaveClass(
      'section-heading-row',
    );
  });
});
