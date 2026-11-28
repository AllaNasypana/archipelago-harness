import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GuardedLink } from './guarded-link';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockReset());

function renderLink(isArmed: boolean) {
  const guard = fakeLeaveGuard({ isArmed: vi.fn(() => isArmed) });
  const Wrapper = guardWrapper(guard);
  renderWithI18n(
    <Wrapper>
      <GuardedLink href="/en/projects" className="custom">
        Projects
      </GuardedLink>
    </Wrapper>,
  );
  return { guard, user: userEvent.setup() };
}

const link = () => screen.getByRole('link', { name: 'Projects' });

describe('GuardedLink', () => {
  it('is a plain link with its href and className (AC-1)', () => {
    renderLink(false);

    expect(link()).toHaveAttribute('href', '/en/projects');
    expect(link()).toHaveClass('custom');
  });

  it('holds a click while armed and runs the push only when the request is let through (AC-1)', async () => {
    const { guard, user } = renderLink(true);

    await user.click(link());

    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    vi.mocked(guard.request).mock.calls[0]?.[0]();
    expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects');
  });

  it.each([['Control'], ['Meta'], ['Shift']])(
    'does not ask for a %s-click, but asks for the plain click after it (AC-1)',
    async (key) => {
      const { guard, user } = renderLink(true);

      await user.keyboard(`{${key}>}`);
      await user.click(link());
      await user.keyboard(`{/${key}}`);
      expect(guard.request).not.toHaveBeenCalled();

      await user.click(link());
      expect(guard.request).toHaveBeenCalledTimes(1);
    },
  );

  it('does not ask for a middle-click, but asks for the plain click after it (AC-1)', async () => {
    const { guard, user } = renderLink(true);

    await user.pointer({ keys: '[MouseMiddle]', target: link() });
    expect(guard.request).not.toHaveBeenCalled();

    await user.click(link());
    expect(guard.request).toHaveBeenCalledTimes(1);
  });
});
