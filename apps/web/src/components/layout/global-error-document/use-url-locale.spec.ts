import { renderHook } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { useUrlLocale } from './use-url-locale';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

describe('useUrlLocale', () => {
  it.each([
    ['/uk/a', 'uk'],
    ['/fr/a', 'en'],
    [null, 'en'],
  ] as const)('reads the pathname %j as %s (AC-3)', (pathname, expected) => {
    vi.mocked(usePathname).mockReturnValue(pathname as string);

    const { result } = renderHook(() => useUrlLocale());

    expect(result.current).toBe(expected);
  });
});
