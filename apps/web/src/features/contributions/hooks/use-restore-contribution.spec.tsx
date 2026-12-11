import { renderHook } from '@testing-library/react';
import { RestoreContributionContext } from '../components/restore-contribution-context';
import { useRestoreContribution } from './use-restore-contribution';

describe('useRestoreContribution (US-04-14-web AC-3, pattern 05)', () => {
  it('returns the value of the Provider above it and throws without one', () => {
    const value = { restore: vi.fn(), pending: null };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useRestoreContribution(), {
      wrapper: ({ children }) => (
        <RestoreContributionContext value={value}>{children}</RestoreContributionContext>
      ),
    });

    expect(result.current).toBe(value);
    expect(() => renderHook(() => useRestoreContribution())).toThrow(/RestoreContribution/);
  });
});
