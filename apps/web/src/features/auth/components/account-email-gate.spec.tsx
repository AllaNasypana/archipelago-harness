import { requireAccount } from '../utils/require-account';
import { AccountEmail } from './account-email';
import { AccountEmailGate } from './account-email-gate';

vi.mock('../utils/require-account', () => ({ requireAccount: vi.fn() }));
vi.mock('./account-email', () => ({ AccountEmail: () => null }));

const account = vi.mocked(requireAccount);
const unverified = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: false };

beforeEach(() => {
  account.mockReset().mockResolvedValue(unverified);
});

describe('AccountEmailGate', () => {
  it.each([['en'], ['uk']] as const)(
    'renders AccountEmail with { locale, account } for %s (AC-2)',
    async (locale) => {
      const element = await AccountEmailGate({ locale });

      expect(element.type).toBe(AccountEmail);
      expect(element.props).toEqual({ locale, account: unverified });
      expect(account).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('passes a null account through so the card shows the load error (AC-5)', async () => {
    account.mockResolvedValue(null);

    const element = await AccountEmailGate({ locale: 'en' });

    expect(element.type).toBe(AccountEmail);
    expect(element.props).toEqual({ locale: 'en', account: null });
  });

  it('lets the redirect propagate and returns nothing (AC-2)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(AccountEmailGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
