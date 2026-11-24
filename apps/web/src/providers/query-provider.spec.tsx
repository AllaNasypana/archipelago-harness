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
});
