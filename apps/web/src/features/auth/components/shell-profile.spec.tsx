import { ProfileMenu } from '@/components/layout/profile-menu';
import { requireAccount } from '../utils/require-account';
import { LogOutButton } from './log-out-button';
import { ShellProfile } from './shell-profile';

vi.mock('../utils/require-account', () => ({ requireAccount: vi.fn() }));

const account = vi.mocked(requireAccount);

beforeEach(() => {
  account.mockReset();
});

describe('ShellProfile', () => {
  it('renders ProfileMenu with the account Full Name (AC-1)', async () => {
    account.mockResolvedValue({
      fullName: 'Олена Петренко',
      email: 'o@example.com',
      emailVerified: true,
    });

    const element = await ShellProfile({ locale: 'uk' });

    expect(element.type).toBe(ProfileMenu);
    expect(element.props).toEqual({
      fullName: 'Олена Петренко',
      logOut: expect.objectContaining({ type: LogOutButton }),
    });
    expect(account).toHaveBeenCalledWith('uk');
  });

  it('renders the neutral ProfileMenu when the account could not be read (AC-7)', async () => {
    account.mockResolvedValue(null);

    const element = await ShellProfile({ locale: 'en' });

    expect(element.type).toBe(ProfileMenu);
    expect(element.props).toEqual({
      fullName: null,
      logOut: expect.objectContaining({ type: LogOutButton }),
    });
  });

  it('lets a redirect from requireAccount propagate (AC-6)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ShellProfile({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
