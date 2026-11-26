import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { AccountEmailFallback, AccountEmailGate, requireAccount } from '@/features/auth';
import AccountPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({
  requireAccount: vi.fn(),
  AccountEmailGate: () => null,
  AccountEmailFallback: () => null,
}));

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
    'wraps one AccountEmailGate in Suspense with the AccountEmailFallback for %s (AC-1, AC-7)',
    async (locale) => {
      const elements = collect(await AccountPage(params(locale)));

      const boundaries = elements.filter((element) => element.type === Suspense);
      expect(boundaries).toHaveLength(1);
      const fallback = boundaries[0]?.props.fallback as ReactElement<Props>;
      expect(fallback.type).toBe(AccountEmailFallback);
      expect(fallback.props).toEqual({ locale });
      const gates = collect(boundaries[0]?.props.children).filter(
        (element) => element.type === AccountEmailGate,
      );
      expect(gates).toHaveLength(1);
      expect(gates[0]?.props).toEqual({ locale });
      const order = elements.map((element) => element.type);
      expect(order.indexOf(Suspense)).toBeGreaterThan(order.indexOf('p'));
    },
  );

  it.each([['en'], ['uk']])(
    'does not call requireAccount itself for %s: the gate reads the session (AC-1)',
    async (locale) => {
      await AccountPage(params(locale));

      expect(account).not.toHaveBeenCalled();
    },
  );

  it('resolves with its frame while the session read never settles (AC-1)', async () => {
    account.mockReturnValue(new Promise(() => {}));

    const settled = await Promise.race([
      AccountPage(params('en')).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]);

    expect(settled).toBe(true);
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
