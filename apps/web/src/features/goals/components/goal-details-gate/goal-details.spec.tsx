import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { buttonVariants } from '@/styles/button-variants';
import type { GoalRead } from '@/lib/api/get-goal';
import { TestProviders } from '@/test/render-with-i18n';
import { GoalDetails as GoalDetailsBase } from './goal-details';

/** Goal Details takes the Contributions section as a slot (D-04-29); most cases leave it empty. */
function GoalDetails({
  contributions = null,
  ...props
}: Omit<ComponentProps<typeof GoalDetailsBase>, 'contributions'> & { contributions?: ReactNode }) {
  return <GoalDetailsBase {...props} contributions={contributions} />;
}

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

/** The Progress History card reads in the browser (US-05-04-web); a `200` keeps setup quiet. */
const historyFetch = vi.fn<typeof fetch>();
const historyPage = (events: object[] = []) =>
  new Response(JSON.stringify({ items: events, nextCursor: null, totalCount: events.length }), {
    status: 200,
  });
beforeEach(() => {
  historyFetch.mockReset().mockImplementation(async () => historyPage());
  vi.stubGlobal('fetch', historyFetch);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** Goal Details always mounts the client island of Archive / Restore, which needs a QueryClient. */
function renderWithI18n(ui: ReactElement, locale: 'en' | 'uk' = 'en') {
  return render(
    <TestProviders locale={locale}>
      <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
    </TestProviders>,
  );
}

const active: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: 'Train weekly.\nRest well.',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 72,
  deadline: '2026-11-23',
  overdue: false,
  archivedWithProject: false,
  version: 2,
  project: { id: 'p-7', name: 'Health Plan', archived: false },
};
const withProjectArchived = (goal: GoalRead): GoalRead => ({
  ...goal,
  project: { ...goal.project, archived: true },
});

const TEXTS = {
  en: {
    back: 'Goals',
    details: 'Details',
    project: 'Project',
    description: 'Description',
    none: 'No description',
    priority: 'Priority',
    hint: 'High focus',
    status: 'Status',
    deadline: 'Deadline',
    noDeadline: 'No deadline',
    date: 'Nov 23, 2026',
    active: 'Active',
    completed: 'Completed',
    archived: 'Archived',
    projectArchived: 'Archived',
    progress: 'Progress',
    contributions: 'Contributions',
    empty: 'No contributions yet',
    emptyText: 'Time you invest in this goal will appear here.',
  },
  uk: {
    back: 'Цілі',
    details: 'Деталі',
    project: 'Проєкт',
    description: 'Опис',
    none: 'Без опису',
    priority: 'Пріоритет',
    hint: 'Високий фокус',
    status: 'Статус',
    deadline: 'Дедлайн',
    noDeadline: 'Без дедлайну',
    date: '23 лист. 2026 р.',
    active: 'Активна',
    completed: 'Виконана',
    archived: 'Архівна',
    projectArchived: 'Архівний',
    progress: 'Прогрес',
    contributions: 'Внески',
    empty: 'Внесків ще немає',
    emptyText: 'Тут зʼявиться час, який ви вкладете в цю ціль.',
  },
} as const;
const OVERDUE = { en: 'Overdue', uk: 'Прострочено' } as const;
const deadlineValue = (locale: 'en' | 'uk') =>
  section(TEXTS[locale].details).getByText(TEXTS[locale].deadline)
    .nextElementSibling as HTMLElement;
const title = () => screen.getByRole('heading', { level: 1 });
const section = (name: string) => within(screen.getByRole('region', { name }));
const HISTORY = { en: 'Progress History', uk: 'Історія прогресу' } as const;
const UPDATE = { en: 'Update Progress', uk: 'Оновити прогрес' } as const;
/** Statuses outside the Progress History card, whose loading and count are statuses of its own. */
const pageStatuses = (locale: 'en' | 'uk' = 'en') => {
  const history = screen.getByRole('region', { name: HISTORY[locale] });
  return screen.queryAllByRole('status').filter((status) => !history.contains(status));
};

describe('GoalDetails (Active)', () => {
  it.each(['en', 'uk'] as const)(
    'shows a back link to the Goals list and the name as h1 with Priority and Status badges in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      expect(screen.getByRole('link', { name: TEXTS[locale].back })).toHaveAttribute(
        'href',
        `/${locale}/goals`,
      );
      expect(title()).toHaveTextContent('Run a marathon');
      expect(within(title()).getByText('P1')).toHaveClass('badge', 'badge-accent');
      expect(within(title()).getByText(TEXTS[locale].active)).toHaveClass('badge-success');
      expect(within(title()).queryByText(TEXTS[locale].archived)).toBeNull();
    },
  );

  it('gives the h1 the page-title id and a tab index for focus (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={active} />);

    expect(title()).toHaveAttribute('id', 'page-title');
    expect(title()).toHaveAttribute('tabindex', '-1');
  });

  it.each(['en', 'uk'] as const)('shows every Details row in %s (AC-1, AC-5)', (locale) => {
    renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

    const details = section(TEXTS[locale].details);
    expect(details.getByText(TEXTS[locale].project)).toBeVisible();
    expect(details.getByRole('link', { name: 'Health Plan' })).toHaveAttribute(
      'href',
      `/${locale}/projects/p-7`,
    );
    expect(details.getByText(TEXTS[locale].description)).toBeVisible();
    expect(details.getByText(/Train weekly\./)).toHaveTextContent('Train weekly.\nRest well.', {
      normalizeWhitespace: false,
    });
    expect(details.getByText(TEXTS[locale].priority)).toBeVisible();
    expect(details.getByText(`P1 · ${TEXTS[locale].hint}`)).toBeVisible();
    expect(details.getByText(TEXTS[locale].status)).toBeVisible();
    expect(details.getByText(TEXTS[locale].active)).toHaveClass('badge-success');
    expect(details.getByText(TEXTS[locale].deadline)).toBeVisible();
    expect(details.getByText(TEXTS[locale].date)).toBeVisible();
  });

  it('lays Details out as a description list (AC-1)', () => {
    const { container } = renderWithI18n(<GoalDetails locale="en" goal={active} />);

    expect(container.querySelectorAll('dl')).toHaveLength(1);
    expect(container.querySelectorAll('dt')).toHaveLength(5);
  });

  it.each(['en', 'uk'] as const)(
    'shows a muted "no description" and "no deadline" for null values in %s (AC-1)',
    (locale) => {
      renderWithI18n(
        <GoalDetails locale={locale} goal={{ ...active, description: null, deadline: null }} />,
        locale,
      );

      const details = section(TEXTS[locale].details);
      expect(details.getByText(TEXTS[locale].none)).toHaveClass('text-muted-foreground');
      expect(details.getByText(TEXTS[locale].noDeadline)).toHaveClass('text-muted-foreground');
    },
  );

  it('wraps a long Project name link (AC-5)', () => {
    const name = 'P'.repeat(120);
    renderWithI18n(
      <GoalDetails locale="en" goal={{ ...active, project: { ...active.project, name } }} />,
    );

    expect(section('Details').getByRole('link', { name })).toHaveClass('link', 'wrap-anywhere');
  });

  it.each(['en', 'uk'] as const)(
    'shows the Progress section and no built-in Contributions block in %s (US-04-11-web AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      expect(section(TEXTS[locale].progress).getByText('72%')).toBeVisible();
      expect(screen.queryByRole('region', { name: TEXTS[locale].contributions })).toBeNull();
      expect(screen.queryByText(TEXTS[locale].empty)).toBeNull();
      expect(screen.queryByText(TEXTS[locale].emptyText)).toBeNull();
    },
  );

  it('renders the Contributions slot after Progress, as given (US-04-11-web AC-1, D-04-29)', () => {
    renderWithI18n(
      <GoalDetails
        locale="en"
        goal={active}
        contributions={<section aria-label="Slot section">Slot content</section>}
      />,
    );

    const progress = screen.getByRole('region', { name: 'Progress' });
    const slot = screen.getByRole('region', { name: 'Slot section' });
    expect(slot).toHaveTextContent('Slot content');
    expect(progress.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ['P1', 'badge-accent'],
    ['P2', 'badge-warning'],
    ['P3', 'badge-neutral'],
  ] as const)('colors the %s title badge %s (AC-1)', (priority, cls) => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...active, priority }} />);

    expect(within(title()).getByText(priority)).toHaveClass(cls);
  });

  it('shows no banner, tab, Activity feed or Delete, only the Archive button and the back, Edit and Project links (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={active} />);

    expect(pageStatuses()).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Archive',
      'Update Progress',
    ]);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.getAllByRole('link')).toHaveLength(3);
    for (const word of [/activity/i, /delete/i, /restore/i, /overdue/i]) {
      expect(screen.queryByText(word)).toBeNull();
    }
  });

  it('shows the name and description as stored, never translated (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="uk" goal={active} />, 'uk');

    expect(title()).toHaveTextContent('Run a marathon');
    expect(section('Деталі').getByText(/Train weekly\./)).toBeVisible();
  });
});

describe('GoalDetails (Completed)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the Completed badge with a check icon in the title and in Status in %s (AC-2)',
    (locale) => {
      renderWithI18n(
        <GoalDetails locale={locale} goal={{ ...active, status: 'completed', progress: 100 }} />,
        locale,
      );

      const badge = within(title()).getByText(TEXTS[locale].completed);
      expect(badge).toHaveClass('badge-info');
      expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(section(TEXTS[locale].details).getByText(TEXTS[locale].completed)).toBeVisible();
      expect(within(title()).queryByText(TEXTS[locale].active)).toBeNull();
    },
  );

  it('shows the locked-progress hint and no 100% hint (AC-2)', () => {
    renderWithI18n(
      <GoalDetails locale="en" goal={{ ...active, status: 'completed', progress: 100 }} />,
    );

    expect(section('Progress').getByText(/Progress is locked/)).toBeVisible();
    expect(screen.queryByText(/stays active/)).toBeNull();
  });

  it('shows the 100% hint for an Active Goal at 100 (AC-2)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...active, progress: 100 }} />);

    expect(
      section('Progress').getByText(/It stays active until you mark it as completed\./),
    ).toBeVisible();
  });
});

describe('GoalDetails (archived Goal)', () => {
  const archived: GoalRead = { ...active, archived: true };

  it.each(['en', 'uk'] as const)(
    'shows the Archived badge in the title and in Status and an info banner in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={archived} />, locale);

      expect(within(title()).getByText(TEXTS[locale].archived)).toHaveClass('badge-neutral');
      expect(section(TEXTS[locale].details).getByText(TEXTS[locale].archived)).toHaveClass(
        'badge-neutral',
      );
      const statuses = pageStatuses(locale);
      expect(statuses).toHaveLength(1);
      expect(statuses[0]).toBeVisible();
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it('shows no Archived badge beside the Project link (AC-3)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={archived} />);

    const link = section('Details').getByRole('link', { name: 'Health Plan' });
    expect(within(link.parentElement!).queryByText('Archived')).toBeNull();
  });
});

describe('GoalDetails (archived Project)', () => {
  const underArchived = withProjectArchived(active);

  it.each(['en', 'uk'] as const)(
    'shows a warning banner and an Archived badge beside the Project link, none on the Goal, in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={underArchived} />, locale);

      expect(screen.getByRole('alert')).toBeVisible();
      expect(pageStatuses(locale)).toHaveLength(0);
      const link = section(TEXTS[locale].details).getByRole('link', { name: 'Health Plan' });
      expect(within(link.parentElement!).getByText(TEXTS[locale].projectArchived)).toHaveClass(
        'badge-neutral',
      );
      expect(within(title()).queryByText(TEXTS[locale].archived)).toBeNull();
    },
  );

  it('shows no 100% hint for an Active Goal at 100 (AC-2)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...underArchived, progress: 100 }} />);

    expect(screen.queryByText(/stays active/)).toBeNull();
  });
});

describe('GoalDetails (Goal and Project archived)', () => {
  it.each(['en', 'uk'] as const)(
    'shows both Archived badges and the restore-the-project-first banner in %s (AC-3)',
    (locale) => {
      renderWithI18n(
        <GoalDetails locale={locale} goal={withProjectArchived({ ...active, archived: true })} />,
        locale,
      );

      expect(within(title()).getByText(TEXTS[locale].archived)).toBeVisible();
      const details = section(TEXTS[locale].details);
      const badges = details.getAllByText(
        new RegExp(`^(${TEXTS[locale].archived}|${TEXTS[locale].projectArchived})$`),
      );
      expect(badges).toHaveLength(2);
      const banner = within(screen.getByRole('alert'));
      expect(
        banner.getByRole('heading', {
          level: 2,
          name:
            locale === 'en'
              ? 'This goal and its project are archived'
              : 'Ця ціль і її проєкт в архіві',
        }),
      ).toBeVisible();
    },
  );
});

describe('GoalDetails Edit action (AC-1)', () => {
  const completed: GoalRead = { ...active, status: 'completed' };
  const edit = (locale: 'en' | 'uk') => ({ en: 'Edit', uk: 'Редагувати' })[locale];

  it.each(['en', 'uk'] as const)(
    'shows an Edit link to the edit page of an Active Goal in the page header in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      const link = screen.getByRole('link', { name: edit(locale) });
      expect(link).toHaveAttribute('href', `/${locale}/goals/g-1/edit`);
      expect(link.getAttribute('href')).not.toContain('?');
      expect(link.closest('header')).toContainElement(title());
    },
  );

  it('shows Edit for a Completed Goal of an Active Project (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={completed} />);

    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/en/goals/g-1/edit',
    );
  });

  it.each([
    ['an archived Goal', { ...active, archived: true }],
    ['a Goal of an archived Project', withProjectArchived(active)],
    ['an archived Goal of an archived Project', withProjectArchived({ ...active, archived: true })],
    ['a Completed Goal of an archived Project', withProjectArchived(completed)],
  ])('shows no Edit for %s, while an editable one does (AC-1)', (_name, goal) => {
    const editable = renderWithI18n(<GoalDetails locale="en" goal={active} />);
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument();
    editable.unmount();

    renderWithI18n(<GoalDetails locale="en" goal={goal} />);

    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
  });
});

describe('GoalDetails Archive and Restore actions (US-03-07-web AC-1, AC-3, AC-4)', () => {
  const archivedGoal: GoalRead = { ...active, archived: true };
  const header = () => title().closest('header')!;
  const buttons = () => screen.queryAllByRole('button').map((button) => button.textContent);

  it.each(['en', 'uk'] as const)(
    'shows Edit, then Archive, in the page header of an Active Goal in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      const edit = screen.getByRole('link', { name: locale === 'en' ? 'Edit' : 'Редагувати' });
      const archive = screen.getByRole('button', {
        name: locale === 'en' ? 'Archive' : 'Архівувати',
      });
      expect(header()).toContainElement(archive);
      expect(edit.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.queryByRole('button', { name: /delete|restore/i })).toBeNull();
    },
  );

  it('shows Reopen Goal, then Archive, for a Completed Goal of an Active Project (AC-1; US-03-08-web AC-4)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...active, status: 'completed' }} />);

    expect(buttons()).toEqual(['Reopen Goal', 'Archive']);
  });

  it('shows Restore Goal alone, with no Edit and no Archive, for an archived Goal (AC-3)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={archivedGoal} />);

    expect(buttons()).toEqual(['Restore Goal']);
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Restore Goal' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it('shows Restore Goal disabled and described by the both-archived banner (AC-4)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={withProjectArchived(archivedGoal)} />);

    const restore = screen.getByRole('button', { name: 'Restore Goal' });
    expect(buttons()).toEqual(['Restore Goal']);
    expect(restore).toHaveAttribute('aria-disabled', 'true');
    expect(restore).toHaveAccessibleDescription(
      /This goal and its project are archived[\s\S]*Restore the project “Health Plan” first/,
    );
  });

  it('shows no action and no empty action wrapper gap for a Goal of an archived Project (AC-4)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={withProjectArchived(active)} />);

    expect(buttons()).toEqual([]);
    expect(header().querySelector('a[href$="/edit"]')).toBeNull();
    const wrapper = header().querySelector('[class*="empty:hidden"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toBeEmptyDOMElement();
  });
});

describe('GoalDetails (Goal archived with its Project) (AC-1, AC-2)', () => {
  const together: GoalRead = {
    ...withProjectArchived({ ...active, archived: true }),
    archivedWithProject: true,
  };
  const header = () => title().closest('header')!;
  const TOGETHER = {
    en: {
      title: 'The project “Health Plan” is archived',
      text: 'This goal was archived with it. Restoring the project restores this goal too.',
      go: 'Go to the project',
    },
    uk: {
      title: 'Проєкт «Health Plan» в архіві',
      text: 'Цю ціль архівовано разом із ним. Відновлення проєкту відновить і цю ціль.',
      go: 'Перейти до проєкту',
    },
  } as const;

  it.each(['en', 'uk'] as const)(
    'shows the banner with the Project, the text and the link, no action and an empty wrapper, and both Archived badges in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={together} />, locale);

      const banner = within(screen.getByRole('alert'));
      expect(banner.getByRole('heading', { level: 2, name: TOGETHER[locale].title })).toBeVisible();
      expect(banner.getByText(TOGETHER[locale].text)).toBeVisible();
      expect(banner.getByRole('link', { name: TOGETHER[locale].go })).toHaveAttribute(
        'href',
        `/${locale}/projects/p-7`,
      );
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.queryByRole('link', { name: /^(Edit|Редагувати)$/ })).toBeNull();
      const wrapper = header().querySelector('[class*="empty:hidden"]');
      expect(wrapper).not.toBeNull();
      expect(wrapper).toBeEmptyDOMElement();
      expect(within(title()).getByText(TEXTS[locale].archived)).toHaveClass('badge-neutral');
      const link = section(TEXTS[locale].details).getByRole('link', { name: 'Health Plan' });
      expect(within(link.parentElement!).getByText(TEXTS[locale].projectArchived)).toBeVisible();
    },
  );

  it('keeps the order banner and a disabled Restore Goal for a Goal archived on its own (AC-2)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...together, archivedWithProject: false }} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Restore the project “Health Plan” first, then restore the goal.',
    );
    expect(screen.getByRole('button', { name: 'Restore Goal' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('GoalDetails Complete and Reopen actions (US-03-08-web AC-1, AC-4)', () => {
  const atMax: GoalRead = { ...active, progress: 100 };
  const completed: GoalRead = { ...active, status: 'completed', progress: 100 };
  const header = () => title().closest('header')!;
  const buttons = () => screen.queryAllByRole('button').map((button) => button.textContent);
  const LABELS = {
    en: { complete: 'Mark as Completed', reopen: 'Reopen Goal', edit: 'Edit', archive: 'Archive' },
    uk: {
      complete: 'Позначити виконаною',
      reopen: 'Відкрити знову',
      edit: 'Редагувати',
      archive: 'Архівувати',
    },
  } as const;

  it.each(['en', 'uk'] as const)(
    'shows Mark as Completed, then Edit, then Archive in the header of an Active Goal at 100 in %s (AC-1)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={atMax} />, locale);

      const complete = screen.getByRole('button', { name: LABELS[locale].complete });
      const edit = screen.getByRole('link', { name: LABELS[locale].edit });
      const archive = screen.getByRole('button', { name: LABELS[locale].archive });
      expect(header()).toContainElement(complete);
      expect(
        complete.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(edit.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(buttons()).toEqual([LABELS[locale].complete, LABELS[locale].archive, UPDATE[locale]]);
    },
  );

  it('shows the at-max hint beside Mark as Completed (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={atMax} />);

    expect(
      section('Progress').getByText(/It stays active until you mark it as completed\./),
    ).toBeVisible();
  });

  it.each([
    ['below 100', active],
    ['archived', { ...atMax, archived: true }],
    ['under an archived Project', withProjectArchived(atMax)],
  ])('shows no Mark as Completed for an Active Goal %s (AC-1)', (_name, goal) => {
    renderWithI18n(<GoalDetails locale="en" goal={goal} />);

    expect(screen.queryByRole('button', { name: 'Mark as Completed' })).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows Reopen Goal, then Edit, then Archive, all outline, with the locked hint for a Completed Goal in %s (AC-4)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={completed} />, locale);

      const reopen = screen.getByRole('button', { name: LABELS[locale].reopen });
      const edit = screen.getByRole('link', { name: LABELS[locale].edit });
      const archive = screen.getByRole('button', { name: LABELS[locale].archive });
      expect(header()).toContainElement(reopen);
      expect(reopen.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(edit.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(reopen).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(archive).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(buttons()).toEqual([LABELS[locale].reopen, LABELS[locale].archive]);
    },
  );

  it('shows the locked hint beside Reopen Goal (AC-4)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={completed} />);

    expect(section('Progress').getByText(/Progress is locked/)).toBeVisible();
  });

  it.each([
    ['an Active Goal', { ...active, progress: 100 }],
    ['an archived Completed Goal', { ...completed, archived: true }],
    ['a Completed Goal under an archived Project', withProjectArchived(completed)],
  ])('shows no Reopen Goal for %s (AC-4)', (_name, goal) => {
    renderWithI18n(<GoalDetails locale="en" goal={goal} />);

    expect(screen.queryByRole('button', { name: 'Reopen Goal' })).toBeNull();
  });

  it('shows Edit inside the actions of a Goal with no lifecycle button, and nothing for an archived Project (AC-1, AC-4)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={active} />);
    expect(buttons()).toEqual(['Archive', 'Update Progress']);
    expect(screen.getByRole('link', { name: 'Edit' })).toBeVisible();
  });
});

describe('GoalDetails Overdue badge (US-03-12-web AC-1, AC-2, AC-3)', () => {
  const overdue: GoalRead = { ...active, deadline: '2026-11-01', overdue: true };

  it.each(['en', 'uk'] as const)(
    'shows the Overdue badge with a hidden clock icon next to the Deadline date in %s (AC-1, AC-3)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={overdue} />, locale);

      const value = within(deadlineValue(locale));
      const badge = value.getByText(OVERDUE[locale]);
      expect(badge).toHaveClass('badge', 'badge-warning');
      expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(value.getByText(/2026/)).toBeVisible();
      expect(badge.parentElement).toHaveClass('inline-row');
      expect(deadlineValue(locale)).toContainElement(badge);
    },
  );

  it('shows the badge once and not among the title badges (AC-1)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={overdue} />);

    expect(screen.getAllByText('Overdue')).toHaveLength(1);
    expect(within(title()).queryByText('Overdue')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'keeps the Project and Status rows on the shared inline-row class in %s (AC-3)',
    (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={overdue} />, locale);

      const details = section(TEXTS[locale].details);
      const link = details.getByRole('link', { name: 'Health Plan' });
      expect(link.parentElement).toHaveClass('inline-row');
      expect(details.getByText(TEXTS[locale].active).parentElement).toHaveClass('inline-row');
    },
  );

  it.each([
    ['a past deadline', { deadline: '2020-01-01' }],
    ['a Completed Goal', { status: 'completed', progress: 100 }],
    ['an archived Goal', { archived: true }],
    [
      'a Goal of an archived Project',
      { project: { id: 'p-7', name: 'Health Plan', archived: true } },
    ],
  ] as const)(
    'shows no Overdue badge when the api reports false, whatever the date: %s (AC-2)',
    (_name, patch) => {
      const goal: GoalRead = { ...active, ...patch, overdue: false };
      renderWithI18n(<GoalDetails locale="en" goal={goal} />);

      expect(screen.queryByText(/overdue/i)).toBeNull();
    },
  );

  it('shows "No deadline" and no badge for no deadline and overdue false (AC-2)', () => {
    renderWithI18n(<GoalDetails locale="en" goal={{ ...active, deadline: null }} />);

    expect(screen.getByText('No deadline')).toBeVisible();
    expect(screen.queryByText(/overdue/i)).toBeNull();
  });
});

describe('GoalDetails Progress History card (US-05-04-web AC-1, AC-6)', () => {
  const slot = (
    <section aria-labelledby="contributions-slot">
      <h2 id="contributions-slot">Contributions</h2>
    </section>
  );
  const event = {
    id: 'e-1',
    previousProgress: 65,
    newProgress: 72,
    note: 'Long run',
    occurredAt: '2026-11-27T16:42:00.000Z',
    timeZone: 'Europe/Kyiv',
    finalized: false,
  };

  it('shows the cards Details, Progress, Progress History, Contributions in that order (AC-1)', async () => {
    renderWithI18n(<GoalDetails locale="en" goal={active} contributions={slot} />);

    await screen.findByRole('region', { name: 'Progress History' });
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Details', 'Progress', 'Progress History', 'Contributions']);
  });

  it('reads the history of this Goal from the BFF in the browser (AC-1)', async () => {
    historyFetch.mockImplementation(async () => historyPage([event]));
    renderWithI18n(<GoalDetails locale="en" goal={active} />);

    expect(await screen.findByText('Showing 1 of 1')).toBeInTheDocument();
    expect(String((historyFetch.mock.calls[0] as [string])[0])).toBe(
      '/api/goals/g-1/progress-events',
    );
  });

  it.each([
    ['Active', active],
    ['Completed', { ...active, status: 'completed', progress: 100 } satisfies GoalRead],
    ['Archived', { ...active, archived: true } satisfies GoalRead],
    ['an archived Project', withProjectArchived(active)],
    ['an archived Goal and Project', withProjectArchived({ ...active, archived: true })],
  ])('shows the same read-only history card for a Goal that is %s (AC-6)', async (_name, goal) => {
    historyFetch.mockImplementation(async () => historyPage([event]));
    renderWithI18n(<GoalDetails locale="en" goal={goal} />);

    const card = within(await screen.findByRole('region', { name: 'Progress History' }));
    expect(await card.findByRole('table', { name: 'Progress History' })).toBeInTheDocument();
    expect(card.getByRole('status')).toHaveTextContent('Showing 1 of 1');
    expect(card.queryByRole('button')).toBeNull();
    expect(card.queryByRole('link')).toBeNull();
  });

  it('words the card in uk (AC-6)', async () => {
    renderWithI18n(<GoalDetails locale="uk" goal={active} />, 'uk');

    expect(await screen.findByRole('region', { name: 'Історія прогресу' })).toBeInTheDocument();
    expect(await screen.findByText('Оновлень прогресу ще немає')).toBeInTheDocument();
  });
});

describe('GoalDetails Update Progress button (US-05-02-web AC-1)', () => {
  const atMax: GoalRead = { ...active, progress: 100 };
  const completed: GoalRead = { ...active, status: 'completed', progress: 100 };
  const variantClasses = (variant: 'default' | 'outline') => buttonVariants({ variant }).split(' ');
  const updateButtons = (locale: 'en' | 'uk' = 'en') =>
    screen.queryAllByRole('button', { name: UPDATE[locale] });
  const eventsHistory = () =>
    historyFetch.mockImplementation(async () =>
      historyPage([
        {
          id: 'e-1',
          previousProgress: 65,
          newProgress: 72,
          note: null,
          occurredAt: '2026-11-27T16:42:00.000Z',
          timeZone: 'Europe/Kyiv',
          finalized: false,
        },
      ]),
    );

  it.each(['en', 'uk'] as const)(
    'shows one outline Update Progress in the Progress section of an Active Goal in %s',
    async (locale) => {
      eventsHistory();
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      await screen.findByRole('table');
      const button = section(TEXTS[locale].progress).getByRole('button', { name: UPDATE[locale] });
      expect(button).toHaveClass(...variantClasses('outline'), 'w-full', 'xs:w-auto');
      expect(updateButtons(locale)).toHaveLength(1);
      expect(
        screen.getByRole('heading', { level: 2, name: TEXTS[locale].progress }).parentElement,
      ).toContainElement(button);
    },
  );

  it('keeps Update Progress at 100 and leaves Mark as Completed the one primary action', async () => {
    eventsHistory();
    renderWithI18n(<GoalDetails locale="en" goal={atMax} />);

    await screen.findByRole('table');
    const update = screen.getByRole('button', { name: 'Update Progress' });
    const complete = screen.getByRole('button', { name: 'Mark as Completed' });
    expect(update).toHaveClass(...variantClasses('outline'));
    expect(complete).toHaveClass(...variantClasses('default'));
    expect(screen.getAllByRole('button').filter((button) => button.matches('.bg-primary'))).toEqual(
      [complete],
    );
  });

  it.each([
    ['a Completed Goal', completed],
    ['an archived Goal', { ...active, archived: true }],
    ['a Goal of an archived Project', withProjectArchived(active)],
    ['an archived Goal of an archived Project', withProjectArchived({ ...active, archived: true })],
    ['a Completed archived Goal', { ...completed, archived: true }],
  ])(
    'shows no Update Progress for %s, while an Active one does, even in its empty history',
    async (_name, goal) => {
      const editable = renderWithI18n(<GoalDetails locale="en" goal={active} />);
      expect(await screen.findByText('No progress updates yet')).toBeInTheDocument();
      expect(updateButtons()).toHaveLength(2);
      editable.unmount();

      renderWithI18n(<GoalDetails locale="en" goal={goal} />);

      expect(await screen.findByText('No progress updates yet')).toBeInTheDocument();
      expect(updateButtons()).toHaveLength(0);
    },
  );

  it.each(['en', 'uk'] as const)(
    'offers a primary Update Progress in the empty history as well, in %s',
    async (locale) => {
      renderWithI18n(<GoalDetails locale={locale} goal={active} />, locale);

      const history = within(await screen.findByRole('region', { name: HISTORY[locale] }));
      const empty = await history.findByRole('button', { name: UPDATE[locale] });
      expect(empty).toHaveClass(...variantClasses('default'));
      expect(empty).toHaveAttribute('data-empty-history');
      expect(updateButtons(locale)).toHaveLength(2);
      expect(
        section(TEXTS[locale].progress).getByRole('button', { name: UPDATE[locale] }),
      ).not.toHaveAttribute('data-empty-history');
    },
  );

  it('shows the empty-history button only when there is no Event', async () => {
    const empty = renderWithI18n(<GoalDetails locale="en" goal={active} />);
    const emptyCard = within(await screen.findByRole('region', { name: 'Progress History' }));
    expect(await emptyCard.findByRole('button', { name: 'Update Progress' })).toBeVisible();
    empty.unmount();

    eventsHistory();
    renderWithI18n(<GoalDetails locale="en" goal={active} />);

    await screen.findByRole('table');
    expect(
      within(screen.getByRole('region', { name: 'Progress History' })).queryByRole('button'),
    ).toBeNull();
  });

  it('shows the button again for a Goal that is Active and open after a re-read', () => {
    const view = renderWithI18n(<GoalDetails locale="en" goal={completed} />);
    expect(updateButtons()).toHaveLength(0);
    view.unmount();

    renderWithI18n(<GoalDetails locale="en" goal={{ ...completed, status: 'active' }} />);

    expect(updateButtons()).toHaveLength(1);
  });
});
