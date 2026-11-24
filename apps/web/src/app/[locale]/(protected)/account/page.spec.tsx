import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AccountEmail, requireAccount } from '@/features/auth';
import AccountPage, { generateMetadata, instant } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ requireAccount: vi.fn(), AccountEmail: () => null }));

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
const verifiedAccount = {
  fullName: 'Олена Петренко',
  email: 'o@example.com',
  emailVerified: false,
};

beforeEach(() => {
  account.mockReset().mockResolvedValue(verifiedAccount);
});

describe('account page', () => {
  it.each([
    ['en', 'Account', 'Your sign-in email and its verification status.'],
    ['uk', 'Акаунт', 'Ваша адреса для входу та статус її підтвердження.'],
  ])(
    'renders one focusable h1 and the subtitle in %s (AC-1)',
    async (locale, heading, subtitle) => {
      const elements = collect(await AccountPage(params(locale)));

      const h1s = elements.filter((element) => element.type === 'h1');
      expect(h1s.map(text)).toEqual([heading]);
      expect(h1s[0]?.props).toMatchObject({ className: 'page-title', tabIndex: -1 });
      const lines = elements.filter((element) => element.type === 'p');
      expect(lines.map(text)).toEqual([subtitle]);
      expect(lines[0]?.props).toMatchObject({ className: 'page-subtitle' });
    },
  );

  it.each([['en'], ['uk']])(
    'renders one AccountEmail with { locale, account } for %s (AC-1)',
    async (locale) => {
      const elements = collect(await AccountPage(params(locale)));

      const cards = elements.filter((element) => element.type === AccountEmail);
      expect(cards).toHaveLength(1);
      expect(cards[0]?.props).toEqual({ locale, account: verifiedAccount });
    },
  );

  it('passes a null account through so the card shows the load error (AC-1)', async () => {
    account.mockResolvedValue(null);

    const elements = collect(await AccountPage(params('en')));

    expect(elements.filter((element) => element.type === AccountEmail)[0]?.props).toEqual({
      locale: 'en',
      account: null,
    });
    expect(elements.some((element) => element.type === 'h1')).toBe(true);
  });

  it.each([['en'], ['uk']])(
    'awaits requireAccount with the route locale %s (AC-1)',
    async (locale) => {
      await AccountPage(params(locale));

      expect(account).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('propagates the redirect of requireAccount and renders nothing (AC-1)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(AccountPage(params('en'))).rejects.toThrow('NEXT_REDIRECT');
  });

  it('does not build any markup before requireAccount has resolved (AC-1)', async () => {
    let release: (value: typeof verifiedAccount) => void = () => {};
    account.mockReturnValue(new Promise((resolve) => (release = resolve)));

    const rendering = AccountPage(params('en'));
    const settled = vi.fn();
    void rendering.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(settled).not.toHaveBeenCalled();
    release(verifiedAccount);
    expect(collect(await rendering).some((element) => element.type === 'h1')).toBe(true);
  });

  it.each([
    ['en', 'Account · Archipelago'],
    ['uk', 'Акаунт · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(AccountPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('AccountPage instant navigation', () => {
  it('opts out of instant-navigation validation because it awaits requireAccount first', () => {
    expect(instant).toBe(false);
  });
});
