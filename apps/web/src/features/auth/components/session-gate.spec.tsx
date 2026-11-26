import { requireAccount } from '../utils/require-account';
import { SessionGate } from './session-gate';

vi.mock('../utils/require-account', () => ({ requireAccount: vi.fn() }));

const account = vi.mocked(requireAccount);

beforeEach(() => {
  account
    .mockReset()
    .mockResolvedValue({ fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true });
});

describe('SessionGate', () => {
  it.each([['en'], ['uk']] as const)(
    'awaits requireAccount once with the locale %s and renders nothing (AC-2)',
    async (locale) => {
      expect(await SessionGate({ locale })).toBeNull();
      expect(account).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('renders nothing when the account read failed for another reason (AC-5)', async () => {
    account.mockResolvedValue(null);

    expect(await SessionGate({ locale: 'en' })).toBeNull();
  });

  it('lets the redirect of requireAccount propagate (AC-2)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(SessionGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
