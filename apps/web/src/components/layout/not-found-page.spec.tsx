import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NotFoundPage } from './not-found-page';

describe('NotFoundPage', () => {
  it('shows the 404 block with one way back to the Dashboard in en (AC-1)', () => {
    renderWithI18n(<NotFoundPage />, 'en');

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(
      screen.getByText("The page you are looking for doesn't exist or has been moved."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveAttribute(
      'href',
      '/en/dashboard',
    );
  });

  it('links to the uk Dashboard in uk (AC-1)', () => {
    renderWithI18n(<NotFoundPage />, 'uk');

    expect(screen.getByRole('link', { name: 'Перейти до дашборду' })).toHaveAttribute(
      'href',
      '/uk/dashboard',
    );
  });

  it('renders title, sentence and action in uk (AC-4)', () => {
    renderWithI18n(<NotFoundPage />, 'uk');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Сторінки, яку ви шукаєте, не існує або її перемістили.'),
    ).toBeInTheDocument();
  });
});
