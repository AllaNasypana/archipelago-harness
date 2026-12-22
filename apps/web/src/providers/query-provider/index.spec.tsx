import { useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { QueryProvider } from './index';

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

  it('runs mutations at once offline instead of pausing them (US-00-36-web AC-5, D-06-26)', () => {
    function Defaults() {
      return (
        <output>{JSON.stringify(useQueryClient().getDefaultOptions().mutations ?? {})}</output>
      );
    }

    render(
      <QueryProvider>
        <Defaults />
      </QueryProvider>,
    );

    const mutations = JSON.parse(screen.getByRole('status').textContent ?? 'null') as unknown;
    expect(mutations).toMatchObject({ networkMode: 'always' });
  });
});
