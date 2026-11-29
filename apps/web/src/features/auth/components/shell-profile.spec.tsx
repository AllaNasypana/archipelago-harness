import { requireAccount } from '../utils/require-account';
import { ShellProfileMenu } from './shell-profile-menu';
import { ShellProfile } from './shell-profile';

vi.mock('../utils/require-account', () => ({ requireAccount: vi.fn() }));

const account = vi.mocked(requireAccount);

beforeEach(() => {
  account.mockReset();
});

describe('ShellProfile', () => {
  it('renders ShellProfileMenu with the account Full Name (AC-2)', async () => {
    account.mockResolvedValue({
      fullName: 'Олена Петренко',
      email: 'o@example.com',
      emailVerified: true,
    });

    const element = await ShellProfile({ locale: 'uk' });

    expect(element.type).toBe(ShellProfileMenu);
    expect(element.props).toEqual({ fullName: 'Олена Петренко' });
    expect(account).toHaveBeenCalledWith('uk');
  });

  it('renders the neutral ShellProfileMenu when the account could not be read (AC-2)', async () => {
    account.mockResolvedValue(null);

    const element = await ShellProfile({ locale: 'en' });

    expect(element.type).toBe(ShellProfileMenu);
    expect(element.props).toEqual({ fullName: null });
  });

  it('lets a redirect from requireAccount propagate (AC-6)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ShellProfile({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
