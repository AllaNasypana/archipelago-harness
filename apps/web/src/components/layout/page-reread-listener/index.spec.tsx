import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { PageRereadListener } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe('PageRereadListener (AC-1)', () => {
  it('renders nothing (AC-1)', () => {
    const Guard = guardWrapper(fakeLeaveGuard());

    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <Guard>
          <PageRereadListener />
        </Guard>
      </QueryClientProvider>,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
