import { render, screen, within } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import type { Project } from '@/lib/api/get-project';
import { ProjectDetails } from './project-details';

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

  it('shows no banner, action, tab, date or progress (AC-1)', () => {
    const { container } = render(<ProjectDetails locale="en" project={active} />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
    expect(container.querySelector('time')).toBeNull();
    for (const word of [/activity/i, /delete/i, /archive\b/i, /create goal/i, /updated/i]) {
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

  it('offers no edit, archive, restore or create action (AC-2)', () => {
    render(<ProjectDetails locale="en" project={archived} />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    for (const word of [/restore\b(?! it)/i, /edit\b(?! it)/i, /archive\b/i, /create goal/i]) {
      expect(screen.queryByRole('link', { name: word })).toBeNull();
    }
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
