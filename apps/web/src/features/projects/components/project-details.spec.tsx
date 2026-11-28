import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as renderUi, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { ProjectDetails } from './project-details';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const tree = (ui: ReactElement, locale: Locale) => (
  <I18nProvider locale={locale} messages={getMessages(locale)}>
    <LeaveGuardProvider>
      <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
    </LeaveGuardProvider>
  </I18nProvider>
);
/** The client actions of the header need the i18n and query providers the app shell supplies. */
function render(ui: ReactElement & { props: { locale: Locale } }) {
  const view = renderUi(tree(ui, ui.props.locale));
  return {
    ...view,
    rerender: (next: ReactElement & { props: { locale: Locale } }) =>
      view.rerender(tree(next, next.props.locale)),
  };
}

const active: Project = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Walk daily.\nSleep well.',
  priority: 'P1',
  status: 'active',
  version: 2,
};
const archived: Project = { ...active, priority: 'P2', status: 'archived', description: null };

const TEXTS = {
  en: {
    back: 'Projects',
    details: 'Details',
    description: 'Description',
    none: 'No description',
    priority: 'Priority',
    hint: 'High focus',
    status: 'Status',
    active: 'Active',
    archived: 'Archived',
    bannerTitle: 'This project is archived',
    bannerText: 'It is read-only. Restore it to edit it or to work on its goals.',
    goals: 'Goals',
    goalsEmpty: 'No goals yet',
    goalsText: 'Goals of this project will appear here.',
  },
  uk: {
    back: 'Проєкти',
    details: 'Деталі',
    description: 'Опис',
    none: 'Без опису',
    priority: 'Пріоритет',
    hint: 'Високий фокус',
    status: 'Статус',
    active: 'Активний',
    archived: 'Архівний',
    bannerTitle: 'Цей проєкт в архіві',
    bannerText:
      'Він доступний лише для перегляду. Відновіть його, щоб редагувати або працювати з його цілями.',
    goals: 'Цілі',
    goalsEmpty: 'Цілей ще немає',
    goalsText: 'Тут зʼявляться цілі цього проєкту.',
  },
} as const;
const title = () => screen.getByRole('heading', { level: 1 });
const section = (name: string) => within(screen.getByRole('region', { name }));

describe('ProjectDetails (Active)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the name with its priority badge in the %s title and a back link (AC-1, AC-5)',
    (locale) => {
      render(<ProjectDetails locale={locale} project={active} />);

      expect(title()).toHaveTextContent('Health Plan');
      expect(within(title()).getByText('P1')).toHaveClass('badge', 'badge-accent');
      expect(within(title()).queryByText(TEXTS[locale].archived)).toBeNull();
      expect(screen.getByRole('link', { name: TEXTS[locale].back })).toHaveAttribute(
        'href',
        `/${locale}/projects`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the Details card with description, priority and status in %s (AC-1, AC-5)',
    (locale) => {
      render(<ProjectDetails locale={locale} project={active} />);

      const details = section(TEXTS[locale].details);
      expect(details.getByText(TEXTS[locale].description)).toBeVisible();
      expect(details.getByText(/Walk daily\./)).toHaveTextContent('Walk daily.\nSleep well.', {
        normalizeWhitespace: false,
      });
      expect(details.getByText(TEXTS[locale].priority)).toBeVisible();
      expect(details.getByText(`P1 · ${TEXTS[locale].hint}`)).toBeVisible();
      expect(details.getByText(TEXTS[locale].status)).toBeVisible();
      expect(details.getByText(TEXTS[locale].active)).toHaveClass('badge-success');
    },
  );

  it('keeps line breaks and wraps long text in the description (AC-1, AC-5)', () => {
    render(<ProjectDetails locale="en" project={active} />);

    expect(section('Details').getByText(/Walk daily\./)).toHaveClass(
      'whitespace-pre-line',
      'break-words',
    );
    expect(title()).toHaveClass('break-words');
  });

  it.each(['en', 'uk'] as const)(
    'shows a muted "no description" for a null description in %s (AC-1)',
    (locale) => {
      render(<ProjectDetails locale={locale} project={{ ...active, description: null }} />);

      expect(section(TEXTS[locale].details).getByText(TEXTS[locale].none)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)('shows the empty Goals card in %s (AC-1)', (locale) => {
    render(<ProjectDetails locale={locale} project={active} />);

    const goals = section(TEXTS[locale].goals);
    expect(goals.getByText(TEXTS[locale].goalsEmpty)).toBeVisible();
    expect(goals.getByText(TEXTS[locale].goalsText)).toBeVisible();
  });

  it.each([
    ['P1', 'badge-accent'],
    ['P2', 'badge-warning'],
    ['P3', 'badge-neutral'],
  ] as const)('colors the %s title badge %s (AC-1)', (priority, cls) => {
    render(<ProjectDetails locale="en" project={{ ...active, priority }} />);

    expect(within(title()).getByText(priority)).toHaveClass(cls);
  });

  it('shows no banner, tab, date, progress or delete action, and only Archive as a button (AC-1)', () => {
    const { container } = render(<ProjectDetails locale="en" project={active} />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Archive']);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
    expect(container.querySelector('time')).toBeNull();
    for (const word of [/activity/i, /delete/i, /restore/i, /create goal/i, /updated/i]) {
      expect(screen.queryByText(word)).toBeNull();
    }
  });

  it('shows the name as stored, never translated (AC-5)', () => {
    render(<ProjectDetails locale="uk" project={active} />);

    expect(title()).toHaveTextContent('Health Plan');
    expect(section('Деталі').getByText(/Walk daily\./)).toBeVisible();
  });
});

describe('ProjectDetails Edit action (AC-1)', () => {
  it.each([
    ['en', 'Edit'],
    ['uk', 'Редагувати'],
  ] as const)(
    'offers an outline %s Edit link to the edit page for an Active Project',
    (locale, name) => {
      render(<ProjectDetails locale={locale} project={active} />);

      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', `/${locale}/projects/p-1/edit`);
      expect(link).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
    },
  );

  it('puts the Edit link in the page header beside the title (AC-1)', () => {
    render(<ProjectDetails locale="en" project={active} />);

    const header = title().closest('header');
    expect(within(header!).getByRole('link', { name: 'Edit' })).toBeVisible();
  });
});

describe('ProjectDetails (Archived)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the Archived title badge, the status and a read-only info banner in %s (AC-2)',
    (locale) => {
      render(<ProjectDetails locale={locale} project={archived} />);

      expect(within(title()).getByText(TEXTS[locale].archived)).toHaveClass('badge');
      expect(within(title()).getByText('P2')).toHaveClass('badge-warning');
      expect(section(TEXTS[locale].details).getByText(TEXTS[locale].archived)).toHaveClass(
        'badge-neutral',
      );
      const banner = within(screen.getByRole('status'));
      expect(
        banner.getByRole('heading', { level: 2, name: TEXTS[locale].bannerTitle }),
      ).toBeVisible();
      expect(banner.getByText(TEXTS[locale].bannerText)).toBeVisible();
    },
  );

  it.each([
    ['en', 'Restore'],
    ['uk', 'Відновити'],
  ] as const)(
    'offers only the %s Restore button: no Edit, Archive or create action (AC-4)',
    (locale, name) => {
      render(<ProjectDetails locale={locale} project={archived} />);

      const header = title().closest('header');
      expect(within(header!).getByRole('button', { name })).toBeVisible();
      expect(screen.getAllByRole('button')).toHaveLength(1);
      for (const word of [/edit\b(?! it)/i, /archive\b/i, /create goal/i]) {
        expect(screen.queryByRole('link', { name: word })).toBeNull();
        expect(screen.queryByRole('button', { name: word })).toBeNull();
      }
      expect(screen.getAllByRole('link')).toHaveLength(1);
    },
  );
});

describe('ProjectDetails state actions (AC-1, AC-4)', () => {
  it.each([
    ['en', 'Archive'],
    ['uk', 'Архівувати'],
  ] as const)(
    'puts the Edit link, then the %s Archive button, in one wrapping row beside the title (AC-1)',
    (locale, name) => {
      render(<ProjectDetails locale={locale} project={active} />);

      const archive = screen.getByRole('button', { name });
      const edit = screen.getByRole('link', { name: locale === 'en' ? 'Edit' : 'Редагувати' });
      expect(archive.parentElement).toBe(edit.parentElement);
      expect(archive.parentElement).toHaveClass('flex', 'flex-wrap', 'gap-2');
      expect(edit.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(title().closest('header')).toContainElement(archive);
    },
  );

  it('gives the title the id the focus moves to (AC-3, AC-4)', () => {
    render(<ProjectDetails locale="en" project={active} />);

    expect(title()).toHaveAttribute('id', 'project-title');
    expect(title()).toHaveAttribute('tabindex', '-1');
  });

  it('opens the Archive dialog naming the Project from the header button (AC-1)', async () => {
    const user = userEvent.setup();
    render(<ProjectDetails locale="en" project={active} />);

    await user.click(screen.getByRole('button', { name: 'Archive' }));

    expect(
      screen.getByRole('dialog', { name: 'Archive this project?' }),
    ).toHaveAccessibleDescription('“Health Plan” will be archived.');
  });

  it('keeps the state of the actions when the status changes under it (AC-3, D4)', async () => {
    const user = userEvent.setup();
    const view = render(<ProjectDetails locale="en" project={active} />);
    await user.click(screen.getByRole('button', { name: 'Archive' }));
    expect(screen.getByRole('dialog')).toBeVisible();

    view.rerender(<ProjectDetails locale="en" project={{ ...active, status: 'archived' }} />);

    // The open modal hides the page behind it from the accessibility tree.
    expect(screen.getByRole('button', { name: 'Restore', hidden: true })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Edit', hidden: true })).toBeNull();
    expect(screen.getByRole('dialog')).toBeVisible();
  });
});
