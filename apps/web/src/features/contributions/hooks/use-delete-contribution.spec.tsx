import { renderHook } from '@testing-library/react';
import { DeleteContributionContext } from '../components/delete-contribution-context';
import { useDeleteContribution } from './use-delete-contribution';

describe('useDeleteContribution (US-04-08-web AC-1, pattern 05)', () => {
  it('returns the value of the Provider above it and throws without one', () => {
    const value = { open: vi.fn() };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useDeleteContribution(), {
      wrapper: ({ children }) => (
        <DeleteContributionContext value={value}>{children}</DeleteContributionContext>
      ),
    });

    expect(result.current).toBe(value);
    expect(() => renderHook(() => useDeleteContribution())).toThrow(/DeleteContribution/);
  });
});
