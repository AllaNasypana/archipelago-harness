import { useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { QueryProvider } from './query-provider';

function Probe() {
  return <p>{useQueryClient() ? 'has client' : 'no client'}</p>;
}

describe('QueryProvider', () => {
  it('renders its children and provides a query client (AC-2)', () => {
    render(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    );

    expect(screen.getByText('has client')).toBeInTheDocument();
  });

  it('reads never retry on their own and never refetch on window focus (US-03-16-web AC-4, AC-8, D-03-42)', () => {
    function Defaults() {
      return <output>{JSON.stringify(useQueryClient().getDefaultOptions().queries ?? {})}</output>;
    }

    render(
      <QueryProvider>
        <Defaults />
      </QueryProvider>,
    );

    const queries = JSON.parse(screen.getByRole('status').textContent ?? 'null') as unknown;
    expect(queries).toMatchObject({ retry: false, refetchOnWindowFocus: false });
  });
});
