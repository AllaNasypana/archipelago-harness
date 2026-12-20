import { render, screen, within } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireAccount, SessionGate } from '@/features/auth';
import { CreateFirstProjectLink } from '@/features/onboarding';
import WelcomePage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', async () => ({
  requireAccount: vi.fn(),
  SessionGate: () => null,
  WelcomeFeature: (await import('@/features/auth/components/welcome-feature')).WelcomeFeature,
}));

vi.mock('@/features/onboarding', async () => {
  const { ButtonLink } = await import('@/components/ui/button-link');
  const { getMessages } = await import('@/features/i18n');
  return {
    CreateFirstProjectLink: ({ locale }: { locale: 'en' | 'uk' }) => (
      <ButtonLink href={`/${locale}/onboarding/project`}>
        {getMessages(locale).auth.welcome.createFirstProject}
      </ButtonLink>
    ),
  };
});

const query = { project: 'p-1' };
const params = (locale: string) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(query),
});
const account = vi.mocked(requireAccount);

const TEXTS = {
  en: {
    title: 'Welcome',
    heading: 'Welcome to Archipelago',
    subtitle:
      'A simple space to focus on what truly matters, make progress, and keep your long-term goals in view.',
    features: [
      ['Turn your priorities into projects', 'Choose what really matters right now.'],
      ['Set meaningful goals', 'Break big ambitions into clear steps.'],
      ['Keep a weekly focus', 'Stay aligned and make consistent progress.'],
    ],
    skip: 'Skip for Now',
    create: 'Create First Project',
  },
  uk: {
    title: 'Ласкаво просимо',
    heading: 'Вітаємо в Archipelago',
    subtitle:
      'Простий простір, щоб зосередитися на справді важливому, рухатися вперед і не втрачати з поля зору довгострокові цілі.',
    features: [
      ['Перетворіть пріоритети на проєкти', 'Оберіть, що справді важливо зараз.'],
      ['Ставте змістовні цілі', 'Розбийте великі амбіції на зрозумілі кроки.'],
      ['Тримайте тижневий фокус', 'Залишайтеся узгодженими та рухайтеся стабільно.'],
    ],
    skip: 'Пропустити поки що',
    create: 'Створити перший проєкт',
  },
} as const;
const LOCALES = ['en', 'uk'] as const;

async function renderPage(locale: string) {
  return render(await WelcomePage(params(locale)));
}

beforeEach(() => {
  account
    .mockReset()
    .mockResolvedValue({ fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true });
});

describe.each(LOCALES)('welcome page in %s', (locale) => {
  const t = TEXTS[locale];

  it('renders one h1, the subtitle, three feature rows and two links (AC-1)', async () => {
    const { container } = await renderPage(locale);

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: t.heading })).toHaveClass('page-title');
    expect(screen.getByText(t.subtitle)).toHaveClass('page-subtitle');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(container.querySelectorAll('nav, aside')).toHaveLength(0);
  });

  it('has no button and no "Go to Dashboard" text: both actions are links (AC-1)', async () => {
    await renderPage(locale);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(/go to dashboard/i)).toBeNull();
  });

  it('shows the feature titles and descriptions from the messages (AC-1, AC-6)', async () => {
    await renderPage(locale);

    const items = screen.getAllByRole('listitem');
    t.features.forEach(([title, description], index) => {
      expect(within(items[index]).getByText(title)).toBeInTheDocument();
      expect(within(items[index]).getByText(description)).toBeInTheDocument();
    });
  });

  it('puts Create First Project, from its own component, before Skip for Now (US-06-14-web AC-5)', async () => {
    await renderPage(locale);

    const create = screen.getByRole('link', { name: new RegExp(`^${t.create}`) });
    const skip = screen.getByRole('link', { name: t.skip });
    expect(create.compareDocumentPosition(skip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('wraps CreateFirstProjectLink in Suspense with a link-less skeleton, passing the locale and the query on (US-06-14-web AC-5)', async () => {
    const elements = collect(await WelcomePage(params(locale)));

    const boundary = elements.find(
      (element) =>
        element.type === Suspense &&
        collect(element.props.children).some((child) => child.type === CreateFirstProjectLink),
    );
    expect(boundary).toBeDefined();
    const fallback = boundary?.props.fallback as ReactElement<Props>;
    expect(fallback.type).toBe('span');
    expect(fallback.props).toMatchObject({ className: expect.stringContaining('skeleton') });
    expect(collect(fallback).filter((element) => element.type === 'a')).toHaveLength(0);
    const link = collect(boundary?.props.children).find(
      (child) => child.type === CreateFirstProjectLink,
    );
    expect(link?.props).toMatchObject({ locale });
    await expect((link?.props as { searchParams: Promise<unknown> }).searchParams).resolves.toEqual(
      query,
    );
  });

  it('has Skip for Now as a link to the dashboard of the same locale (AC-2, AC-4)', async () => {
    await renderPage(locale);

    expect(screen.getByRole('link', { name: t.skip })).toHaveAttribute(
      'href',
      `/${locale}/dashboard`,
    );
  });

  it('has no form and calls no fetch (AC-2)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { container } = await renderPage(locale);

    expect(container.querySelectorAll('form')).toHaveLength(0);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('shows no verification banner, status or alert (AC-3)', async () => {
    const { container } = await renderPage(locale);

    expect(screen.queryAllByRole('status')).toHaveLength(0);
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/verif|підтверд/i);
  });

  it('renders the same page when the account could not be read (AC-3, AC-5)', async () => {
    account.mockResolvedValue(null);

    await renderPage(locale);

    expect(screen.getByRole('heading', { level: 1, name: t.heading })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: t.skip })).toBeInTheDocument();
  });

  it('hides decorative icons and keeps the two links the only focusable elements with the focus ring (AC-1, AC-6)', async () => {
    const { container } = await renderPage(locale);

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThanOrEqual(3);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
    const focusable = container.querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]',
    );
    expect(focusable).toHaveLength(2);
    focusable.forEach((element) => expect(element).toHaveClass('focus-ring'));
  });

  it('sets the tab title (AC-1, AC-6)', async () => {
    expect(await generateMetadata(params(locale))).toEqual({ title: t.title });
  });
});

type Props = { children?: ReactNode; fallback?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe('welcome page session gate', () => {
  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(WelcomePage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each(LOCALES)(
    'wraps SessionGate with the locale %s in Suspense with a null fallback, as the last child (AC-1, AC-2)',
    async (locale) => {
      const elements = collect(await WelcomePage(params(locale)));

      const boundaries = elements.filter(
        (element) =>
          element.type === Suspense &&
          collect(element.props.children).some((child) => child.type === SessionGate),
      );
      expect(boundaries).toHaveLength(1);
      expect(boundaries[0]?.props.fallback).toBeNull();
      const gates = collect(boundaries[0]?.props.children).filter(
        (element) => element.type === SessionGate,
      );
      expect(gates).toHaveLength(1);
      expect(gates[0]?.props).toEqual({ locale });
      expect(elements.at(-1)?.type).toBe(SessionGate);
    },
  );

  it('does not call requireAccount itself: the gate reads the session (AC-1)', async () => {
    await WelcomePage(params('en'));

    expect(account).not.toHaveBeenCalled();
  });

  it('resolves with its static page while the session read never settles (AC-1)', async () => {
    account.mockReturnValue(new Promise(() => {}));

    const settled = await Promise.race([
      WelcomePage(params('en')).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]);

    expect(settled).toBe(true);
  });

  it('imports neither requireAccount nor a verification source (AC-1, AC-3)', () => {
    const source = readFileSync(join(__dirname, 'page.tsx'), 'utf8');
    const imports = source.split('\n').filter((line) => /^\s*(import|} from)\b/.test(line));

    expect(source).not.toContain('requireAccount');
    expect(imports.filter((line) => /verif/i.test(line))).toEqual([]);
  });
});
