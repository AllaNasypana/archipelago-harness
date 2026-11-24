import { render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireAccount } from '@/features/auth';
import WelcomePage, { generateMetadata, instant } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', async () => ({
  requireAccount: vi.fn(),
  WelcomeFeature: (await import('@/features/auth/components/welcome-feature')).WelcomeFeature,
}));

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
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

  it('renders one h1, the subtitle, three feature rows and one link (AC-1)', async () => {
    const { container } = await renderPage(locale);

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: t.heading })).toHaveClass('page-title');
    expect(screen.getByText(t.subtitle)).toHaveClass('page-subtitle');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(container.querySelectorAll('nav, aside')).toHaveLength(0);
  });

  it('has no button and no "Go to Dashboard" text: Skip for Now is the only action (AC-1)', async () => {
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

  it('awaits requireAccount once with the route locale (AC-5)', async () => {
    await WelcomePage(params(locale));

    expect(account).toHaveBeenCalledExactlyOnceWith(locale);
  });

  it('hides decorative icons and keeps Skip the only focusable element with the focus ring (AC-6)', async () => {
    const { container } = await renderPage(locale);

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThanOrEqual(3);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
    const focusable = container.querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]',
    );
    expect(focusable).toHaveLength(1);
    expect(focusable[0]).toHaveClass('focus-ring');
  });

  it('sets the tab title (AC-1, AC-6)', async () => {
    expect(await generateMetadata(params(locale))).toEqual({ title: t.title });
  });
});

describe('welcome page requireAccount handling', () => {
  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(WelcomePage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('propagates the redirect of requireAccount and renders nothing (AC-5)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(WelcomePage(params('en'))).rejects.toThrow('NEXT_REDIRECT');
  });

  it('does not build any markup before requireAccount has resolved (AC-5)', async () => {
    let release: (value: {
      fullName: string;
      email: string;
      emailVerified: boolean;
    }) => void = () => {};
    account.mockReturnValue(new Promise((resolve) => (release = resolve)));

    const rendering = WelcomePage(params('en'));
    const settled = vi.fn();
    void rendering.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(account).toHaveBeenCalled();
    expect(settled).not.toHaveBeenCalled();
    release({ fullName: 'A', email: 'a@b.c', emailVerified: true });
    render(await rendering);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('imports requireAccount and no verification source (AC-3)', () => {
    const source = readFileSync(join(__dirname, 'page.tsx'), 'utf8');
    const imports = source.split('\n').filter((line) => /^\s*(import|} from)\b/.test(line));

    expect(
      imports.some((line) => line.includes('requireAccount') || source.includes('requireAccount')),
    ).toBe(true);
    expect(imports.filter((line) => /verif/i.test(line))).toEqual([]);
  });
});

describe('WelcomePage instant navigation', () => {
  it('opts out of instant-navigation validation because it awaits requireAccount first', () => {
    expect(instant).toBe(false);
  });
});
