import { screen, within } from '@testing-library/react';
import type { GoalRead } from '@/lib/api/get-goal';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GOAL_BANNER_ID } from '../../constants';
import { GoalBanner } from './goal-banner';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const goal: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 10,
  deadline: null,
  overdue: false,
  archivedWithProject: false,
  version: 1,
  project: { id: 'p-7', name: 'Health Plan', archived: false },
};
const withProject = (archived: boolean, project = true): GoalRead => ({
  ...goal,
  archived,
  project: { ...goal.project, archived: project },
});
const archivedTogether: GoalRead = { ...withProject(true, true), archivedWithProject: true };
const TEXTS = {
  en: {
    archivedTitle: 'This goal is archived',
    archivedText:
      "It is read-only: you can't edit it, add contributions or update its progress. Restore it to make changes.",
    projectTitle: 'The project “Health Plan” is archived',
    projectText: 'This goal is read-only until the project is restored. Restore the project first.',
    bothTitle: 'This goal and its project are archived',
    bothText: 'Restore the project “Health Plan” first, then restore the goal.',
    togetherText: 'This goal was archived with it. Restoring the project restores this goal too.',
    go: 'Go to the project',
  },
  uk: {
    archivedTitle: 'Ця ціль в архіві',
    archivedText:
      'Вона доступна лише для перегляду: її не можна редагувати, додавати до неї внески чи оновлювати прогрес. Відновіть її, щоб вносити зміни.',
    projectTitle: 'Проєкт «Health Plan» в архіві',
    projectText:
      'Ця ціль доступна лише для перегляду, доки проєкт не відновлено. Спочатку відновіть проєкт.',
    bothTitle: 'Ця ціль і її проєкт в архіві',
    bothText: 'Спочатку відновіть проєкт «Health Plan», а потім — ціль.',
    togetherText: 'Цю ціль архівовано разом із ним. Відновлення проєкту відновить і цю ціль.',
    go: 'Перейти до проєкту',
  },
} as const;

describe('GoalBanner', () => {
  it('renders nothing when neither the Goal nor its Project is archived (AC-3)', () => {
    const { container } = renderWithI18n(
      <GoalBanner locale="en" goal={withProject(false, false)} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['en', 'uk'] as const)(
    'shows an info status banner for an archived Goal, with no link, in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalBanner locale={locale} goal={withProject(true, false)} />, locale);

      const banner = within(screen.getByRole('status'));
      expect(
        banner.getByRole('heading', { level: 2, name: TEXTS[locale].archivedTitle }),
      ).toBeVisible();
      expect(banner.getByText(TEXTS[locale].archivedText)).toBeVisible();
      expect(banner.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows a warning alert naming the Project with a link to it for an archived Project in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalBanner locale={locale} goal={withProject(false, true)} />, locale);

      const banner = within(screen.getByRole('alert'));
      expect(
        banner.getByRole('heading', { level: 2, name: TEXTS[locale].projectTitle }),
      ).toBeVisible();
      expect(banner.getByText(TEXTS[locale].projectText)).toBeVisible();
      expect(banner.getByRole('link', { name: TEXTS[locale].go })).toHaveAttribute(
        'href',
        `/${locale}/projects/p-7`,
      );
      expect(screen.queryByRole('status')).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'says to restore the Project first, with the same link, when both are archived in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalBanner locale={locale} goal={withProject(true, true)} />, locale);

      const banner = within(screen.getByRole('alert'));
      expect(
        banner.getByRole('heading', { level: 2, name: TEXTS[locale].bothTitle }),
      ).toBeVisible();
      expect(banner.getByText(TEXTS[locale].bothText)).toBeVisible();
      expect(banner.getByRole('link', { name: TEXTS[locale].go })).toHaveAttribute(
        'href',
        `/${locale}/projects/p-7`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'names the Project, says restoring it restores the Goal too and links to it for a Goal archived with its Project in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalBanner locale={locale} goal={archivedTogether} />, locale);

      const banner = within(screen.getByRole('alert'));
      expect(
        banner.getByRole('heading', { level: 2, name: TEXTS[locale].projectTitle }),
      ).toBeVisible();
      expect(banner.getByText(TEXTS[locale].togetherText)).toBeVisible();
      expect(banner.getByRole('link', { name: TEXTS[locale].go })).toHaveAttribute(
        'href',
        `/${locale}/projects/p-7`,
      );
      expect(screen.queryByRole('status')).toBeNull();
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.queryByText(TEXTS[locale].bothText)).toBeNull();
    },
  );

  it('hides the link icon from assistive technology and offers no button (AC-3)', () => {
    renderWithI18n(<GoalBanner locale="en" goal={withProject(false, true)} />);

    for (const icon of screen.getByRole('alert').querySelectorAll('svg')) {
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('gives only the both-archived banner the id the disabled Restore Goal points to (US-03-07-web AC-4)', () => {
    const both = renderWithI18n(<GoalBanner locale="en" goal={withProject(true, true)} />);
    expect(screen.getByRole('alert')).toHaveAttribute('id', GOAL_BANNER_ID);
    both.unmount();

    for (const goal of [withProject(true, false), withProject(false, true), archivedTogether]) {
      const view = renderWithI18n(<GoalBanner locale="en" goal={goal} />);
      expect(document.getElementById(GOAL_BANNER_ID)).toBeNull();
      view.unmount();
    }
  });
});
