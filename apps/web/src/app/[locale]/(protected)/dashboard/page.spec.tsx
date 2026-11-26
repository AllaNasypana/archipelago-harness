import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { requireAccount, UnverifiedBannerGate } from '@/features/auth';
import DashboardPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ requireAccount: vi.fn(), UnverifiedBannerGate: () => null }));

type Props = { children?: ReactNode; fallback?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
const account = vi.mocked(requireAccount);

beforeEach(() => {
  account
    .mockReset()
    .mockResolvedValue({ fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true });
});

describe('dashboard page', () => {
  it.each([
    ['en', 'Dashboard', 'Your alignment overview will appear here.'],
    ['uk', 'Дашборд', "Тут з'явиться огляд вашої відповідності."],
  ])(
    'renders the h1 and one line of placeholder in %s and nothing else (AC-5)',
    async (locale, heading, line) => {
      const elements = collect(await DashboardPage(params(locale)));

      expect(elements.filter((element) => element.type === 'h1').map(text)).toEqual([heading]);
      expect(elements.filter((element) => element.type === 'p').map(text)).toEqual([line]);
      const tags = elements
        .map((element) => element.type)
        .filter((type) => typeof type === 'string');
      expect(tags.filter((tag) => !['h1', 'p', 'div', 'section', 'main'].includes(tag))).toEqual(
        [],
      );
    },
  );

  it.each([['en'], ['uk']])(
    'wraps one banner gate with the locale %s in Suspense with a null fallback, after the subtitle (AC-1)',
    async (locale) => {
      const elements = collect(await DashboardPage(params(locale)));

      const boundaries = elements.filter((element) => element.type === Suspense);
      expect(boundaries).toHaveLength(1);
      expect(boundaries[0]?.props.fallback).toBeNull();
      const inside = collect(boundaries[0]?.props.children);
      expect(inside.filter((element) => element.type === UnverifiedBannerGate)).toHaveLength(1);
      expect(inside.find((element) => element.type === UnverifiedBannerGate)?.props).toEqual({
        locale,
      });
      const order = elements.map((element) => element.type);
      expect(order.indexOf(Suspense)).toBeGreaterThan(order.indexOf('p'));
      expect(order.indexOf(UnverifiedBannerGate)).toBeGreaterThan(order.indexOf(Suspense));
    },
  );

  it('makes the h1 programmatically focusable for the focus after dismiss (AC-4)', async () => {
    const elements = collect(await DashboardPage(params('en')));

    expect(elements.find((element) => element.type === 'h1')?.props).toMatchObject({
      tabIndex: -1,
    });
  });

  it('keeps the banner decision out of the page: no branch on the account (AC-3)', async () => {
    account.mockResolvedValue({ fullName: 'A', email: 'a@b.c', emailVerified: false });
    const unverified = collect(await DashboardPage(params('en'))).map((element) => element.type);
    account.mockResolvedValue({ fullName: 'A', email: 'a@b.c', emailVerified: true });
    const verified = collect(await DashboardPage(params('en'))).map((element) => element.type);

    expect(unverified).toEqual(verified);
  });

  it('uses the page title and subtitle classes (AC-5)', async () => {
    const elements = collect(await DashboardPage(params('en')));

    expect(elements.find((element) => element.type === 'h1')?.props).toMatchObject({
      className: 'page-title',
    });
    expect(elements.find((element) => element.type === 'p')?.props).toMatchObject({
      className: 'page-subtitle',
    });
  });

  it.each([
    ['en', 'Dashboard · Archipelago'],
    ['uk', 'Дашборд · Archipelago'],
  ])('sets the tab title in %s (AC-5)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-5)', async () => {
    await expect(DashboardPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each([['en'], ['uk']])(
    'does not call requireAccount itself for %s: the gate reads the session (AC-1)',
    async (locale) => {
      await DashboardPage(params(locale));

      expect(account).not.toHaveBeenCalled();
    },
  );

  it('resolves with its frame while the session read never settles (AC-1)', async () => {
    account.mockReturnValue(new Promise(() => {}));

    const settled = await Promise.race([
      DashboardPage(params('en')).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]);

    expect(settled).toBe(true);
  });

  it('renders the same frame for an ended session and a failed read: the gate decides (AC-2, AC-5)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));
    const ended = collect(await DashboardPage(params('en'))).map((element) => element.type);
    account.mockResolvedValue(null);
    const failed = collect(await DashboardPage(params('en'))).map((element) => element.type);

    expect(ended).toEqual(failed);
    expect(failed).toContain('h1');
  });
});
