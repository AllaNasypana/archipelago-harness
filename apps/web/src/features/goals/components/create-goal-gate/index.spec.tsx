import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { requireActiveProjects } from '../../utils/require-active-projects';
import { requireToday } from '../../utils/require-today';
import { CreateGoalGate } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

vi.mock('../../utils/require-active-projects', () => ({ requireActiveProjects: vi.fn() }));
vi.mock('../../utils/require-today', () => ({ requireToday: vi.fn() }));
vi.mock('../create-goal-form', () => ({
  CreateGoalForm: (props: {
    projects: unknown;
    initialProjectId?: string;
    returnHref?: string;
    today?: string;
  }) => (
    <div
      data-testid="form"
      data-projects={JSON.stringify(props.projects)}
      data-initial={props.initialProjectId ?? ''}
      data-return={props.returnHref ?? ''}
      data-today={props.today ?? ''}
    />
  ),
}));
vi.mock('../create-goal-load-error', () => ({
  CreateGoalLoadError: () => <p data-testid="load-error" />,
}));
vi.mock('./create-goal-no-projects', () => ({
  CreateGoalNoProjects: ({ locale }: { locale: string }) => (
    <p data-testid="no-projects" data-locale={locale} />
  ),
}));

type Query = Record<string, string | string[] | undefined>;

const read = vi.mocked(requireActiveProjects);
const readToday = vi.mocked(requireToday);
const TODAY = '2026-11-28';
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const OTHER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const projects = [
  { id: ID, name: 'Health Plan' },
  { id: OTHER_ID, name: 'Career' },
];
const params = (locale: string) => Promise.resolve({ locale });

async function renderGate(locale: 'en' | 'uk' = 'en', query: Query = {}) {
  const element = await CreateGoalGate({
    params: params(locale),
    searchParams: Promise.resolve(query),
  });
  return renderWithI18n(element, locale);
}
const form = () => screen.getByTestId('form');
const banner = () => screen.queryByRole('alert');

const TEXTS = {
  en: {
    goals: 'Goals',
    title: 'Create Goal',
    subtitle: 'Add a concrete outcome to one of your projects.',
    unavailable: 'This project is not available',
    unavailableText: 'Goals can be created only in your active projects. Choose one below.',
  },
  uk: {
    goals: 'Цілі',
    title: 'Створити ціль',
    subtitle: 'Додайте конкретний результат до одного зі своїх проєктів.',
    unavailable: 'Цей проєкт недоступний',
    unavailableText:
      'Цілі можна створювати лише у ваших активних проєктах. Оберіть один із них нижче.',
  },
} as const;

beforeEach(() => {
  read.mockReset().mockResolvedValue(projects);
  readToday.mockReset().mockResolvedValue(TODAY);
});

describe('CreateGoalGate without projectId (AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the Active Projects once for %s and renders the header, the form in the page card and no banner (AC-6)',
    async (locale) => {
      const { container } = await renderGate(locale);

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].subtitle)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS[locale].goals })).toHaveAttribute(
        'href',
        `/${locale}/goals`,
      );
      expect(JSON.parse(form().dataset.projects as string)).toEqual(projects);
      expect(form().dataset.initial).toBe('');
      expect(form().dataset.return).toBe(`/${locale}/goals`);
      expect(form().parentElement).toHaveClass('card', 'form-card');
      expect(container.querySelector('.form-column')).toContainElement(form());
      expect(banner()).toBeNull();
    },
  );
});

describe('CreateGoalGate with a usable projectId (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'preselects the Project and names it in the %s back link to its Details (AC-1)',
    async (locale) => {
      await renderGate(locale, { projectId: OTHER_ID });

      expect(screen.getByRole('link', { name: 'Career' })).toHaveAttribute(
        'href',
        `/${locale}/projects/${OTHER_ID}`,
      );
      expect(screen.queryByRole('link', { name: TEXTS[locale].goals })).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].title })).toBeVisible();
      expect(form().dataset.initial).toBe(OTHER_ID);
      expect(form().dataset.return).toBe(`/${locale}/projects/${OTHER_ID}`);
      expect(JSON.parse(form().dataset.projects as string)).toEqual(projects);
      expect(banner()).toBeNull();
    },
  );

  it('shows a Project name as text, not as markup (AC-1, BR-032)', async () => {
    read.mockResolvedValue([{ id: ID, name: '<b>Plan</b>' }]);

    await renderGate('en', { projectId: ID });

    expect(screen.getByRole('link', { name: '<b>Plan</b>' })).toBeVisible();
  });
});

describe('CreateGoalGate with an unusable projectId (AC-2)', () => {
  it.each([
    ['not a UUID', { projectId: 'abc' }],
    ['empty', { projectId: '' }],
    ['unknown, archived or foreign', { projectId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4eff' }],
    ['uppercase', { projectId: ID.toUpperCase() }],
    ['repeated', { projectId: [ID, OTHER_ID] }],
  ])(
    'shows one warning banner with the same text, nothing preselected and Goals as the back link for a projectId that is %s (AC-2)',
    async (_name, query) => {
      await renderGate('en', query);

      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 2, name: TEXTS.en.unavailable })).toBeVisible();
      expect(screen.getByText(TEXTS.en.unavailableText)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS.en.goals })).toHaveAttribute(
        'href',
        '/en/goals',
      );
      expect(form().dataset.initial).toBe('');
      expect(form().dataset.return).toBe('/en/goals');
    },
  );

  it('shows the Ukrainian banner text (AC-2, AC-5)', async () => {
    await renderGate('uk', { projectId: 'abc' });

    expect(screen.getByRole('heading', { level: 2, name: TEXTS.uk.unavailable })).toBeVisible();
    expect(screen.getByText(TEXTS.uk.unavailableText)).toBeVisible();
    expect(screen.getByRole('link', { name: TEXTS.uk.goals })).toHaveAttribute('href', '/uk/goals');
  });

  it('renders the banner on the server above the card and outside the form, so a chosen Project cannot remove it (AC-2, C3)', async () => {
    const { container } = await renderGate('en', { projectId: 'abc' });

    const alert = screen.getByRole('alert');
    const card = form().parentElement as HTMLElement;
    expect(alert.closest('.card')).toBeNull();
    expect(alert.parentElement).toBe(card.parentElement);
    expect(alert.parentElement).toHaveClass('form-column');
    expect(alert.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(1);
  });
});

describe('CreateGoalGate without an Active Project (AC-3)', () => {
  it.each([
    ['no projectId', {}],
    ['a projectId', { projectId: ID }],
    ['an unusable projectId', { projectId: 'abc' }],
  ])(
    'replaces the form with the block and shows no banner with %s (AC-3)',
    async (_name, query) => {
      read.mockResolvedValue([]);

      await renderGate('uk', query);

      expect(screen.getByTestId('no-projects')).toHaveAttribute('data-locale', 'uk');
      expect(screen.queryByTestId('form')).toBeNull();
      expect(banner()).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: TEXTS.uk.title })).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS.uk.goals })).toHaveAttribute(
        'href',
        '/uk/goals',
      );
    },
  );
});

describe('CreateGoalGate when the Projects could not be read (AC-3)', () => {
  it.each([{}, { projectId: ID }])(
    'renders the Goals header and the load error, no form and no banner, for %j (AC-3)',
    async (query) => {
      read.mockResolvedValue(null);

      await renderGate('en', query);

      expect(screen.getByTestId('load-error')).toBeInTheDocument();
      expect(screen.queryByTestId('form')).toBeNull();
      expect(screen.queryByTestId('no-projects')).toBeNull();
      expect(banner()).toBeNull();
      expect(screen.getByRole('link', { name: TEXTS.en.goals })).toHaveAttribute(
        'href',
        '/en/goals',
      );
    },
  );

  it.each(['NEXT_REDIRECT', 'NEXT_NOT_FOUND'])('lets %s propagate (AC-3)', async (reason) => {
    read.mockRejectedValue(new Error(reason));

    await expect(
      CreateGoalGate({ params: params('en'), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow(reason);
  });
});

describe('CreateGoalGate today (US-00-25-web AC-2, D-04-16)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the api today once for %s and passes it to the form (AC-1, AC-2)',
    async (locale) => {
      await renderGate(locale);

      expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
      expect(form().dataset.today).toBe(TODAY);
    },
  );

  it.each([{}, { projectId: ID }])(
    'renders the Goals header and the load error, no form, when today could not be read, for %j (AC-2)',
    async (query) => {
      readToday.mockResolvedValue(null);

      await renderGate('en', query);

      expect(screen.getByTestId('load-error')).toBeInTheDocument();
      expect(screen.queryByTestId('form')).toBeNull();
      expect(screen.getByRole('link', { name: TEXTS.en.goals })).toHaveAttribute(
        'href',
        '/en/goals',
      );
    },
  );

  it('still shows the no-projects block when there is no Active Project, whatever today says (AC-2)', async () => {
    read.mockResolvedValue([]);
    readToday.mockResolvedValue(null);

    await renderGate('en');

    expect(screen.getByTestId('no-projects')).toBeInTheDocument();
    expect(screen.queryByTestId('load-error')).toBeNull();
  });

  it('lets a session redirect of the today read propagate (AC-2)', async () => {
    readToday.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(
      CreateGoalGate({ params: params('en'), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow('NEXT_REDIRECT');
  });

  it('lets a session redirect of the Projects read propagate while today is fine (AC-2)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(
      CreateGoalGate({ params: params('en'), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow('NEXT_REDIRECT');
  });
});
