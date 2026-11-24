import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { requireAccount, UnverifiedBannerGate } from '@/features/auth';
import DashboardPage, { generateMetadata, instant } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ requireAccount: vi.fn(), UnverifiedBannerGate: () => null }));

type Props = { children?: ReactNode };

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
    'renders the banner gate once with the locale %s, after the subtitle (AC-1, AC-3)',
    async (locale) => {
      const elements = collect(await DashboardPage(params(locale)));

      const gates = elements.filter((element) => element.type === UnverifiedBannerGate);
      expect(gates).toHaveLength(1);
      expect(gates[0]?.props).toEqual({ locale });
      const order = elements.map((element) => element.type);
      expect(order.indexOf(UnverifiedBannerGate)).toBeGreaterThan(order.indexOf('p'));
      expect(order.at(-1)).toBe(UnverifiedBannerGate);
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
    'awaits requireAccount with the route locale %s (AC-6)',
    async (locale) => {
      await DashboardPage(params(locale));

      expect(account).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('renders the page also when the account read failed for another reason (AC-7)', async () => {
    account.mockResolvedValue(null);

    const elements = collect(await DashboardPage(params('en')));

    expect(elements.some((element) => element.type === 'h1')).toBe(true);
  });

  it('propagates the redirect of requireAccount and renders no h1 (AC-6)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(DashboardPage(params('en'))).rejects.toThrow('NEXT_REDIRECT');
  });

  it('does not build any markup before requireAccount has resolved (AC-6)', async () => {
    let release: (value: {
      fullName: string;
      email: string;
      emailVerified: boolean;
    }) => void = () => {};
    account.mockReturnValue(new Promise((resolve) => (release = resolve)));

    const rendering = DashboardPage(params('en'));
    const settled = vi.fn();
    void rendering.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(account).toHaveBeenCalled();
    expect(settled).not.toHaveBeenCalled();
    release({ fullName: 'A', email: 'a@b.c', emailVerified: true });
    expect(collect(await rendering).some((element) => element.type === 'h1')).toBe(true);
  });
});

describe('DashboardPage instant navigation', () => {
  it('opts out of instant-navigation validation because it awaits requireAccount first', () => {
    expect(instant).toBe(false);
  });
});
