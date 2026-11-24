import { renderHook } from '@testing-library/react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { useErrorToast } from './use-error-toast';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const content = { tone: 'destructive', title: 'Boom' } as const;

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
});

describe('useErrorToast', () => {
  it('shows the content (AC-6)', () => {
    showMock.mockReturnValue('t1');
    const { result } = renderHook(() => useErrorToast());

    result.current.show(content);

    expect(showMock).toHaveBeenCalledTimes(1);
    expect(showMock).toHaveBeenCalledWith(content);
    expect(dismissMock).not.toHaveBeenCalled();
  });

  it('dismisses the previous toast before it shows the next one (AC-6)', () => {
    showMock.mockReturnValueOnce('t1').mockReturnValueOnce('t2');
    const { result } = renderHook(() => useErrorToast());
    result.current.show(content);

    result.current.show({ tone: 'warning', title: 'Wait' });

    expect(dismissMock).toHaveBeenCalledTimes(1);
    expect(dismissMock).toHaveBeenCalledWith('t1');
    expect(dismissMock.mock.invocationCallOrder[0]).toBeLessThan(
      showMock.mock.invocationCallOrder[1] as number,
    );
  });

  it('clear dismisses the current toast once (AC-6)', () => {
    showMock.mockReturnValue('t1');
    const { result } = renderHook(() => useErrorToast());
    result.current.show(content);

    result.current.clear();
    result.current.clear();

    expect(dismissMock).toHaveBeenCalledTimes(1);
    expect(dismissMock).toHaveBeenCalledWith('t1');
  });

  it('clear does nothing when no toast was shown (AC-6)', () => {
    const { result } = renderHook(() => useErrorToast());

    result.current.clear();

    expect(dismissMock).not.toHaveBeenCalled();
  });

  it('dismisses the current toast on unmount (AC-6)', () => {
    showMock.mockReturnValue('t1');
    const { result, unmount } = renderHook(() => useErrorToast());
    result.current.show(content);

    unmount();

    expect(dismissMock).toHaveBeenCalledWith('t1');
  });

  it('does not dismiss again on unmount after clear (AC-6)', () => {
    showMock.mockReturnValue('t1');
    const { result, unmount } = renderHook(() => useErrorToast());
    result.current.show(content);
    result.current.clear();
    dismissMock.mockClear();

    unmount();

    expect(dismissMock).not.toHaveBeenCalled();
  });
});
