import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppErrorPage } from './app-error-page';

const en = {
  title: 'Something went wrong',
  pageTitle: 'Something went wrong · Archipelago',
  pageText: "We couldn't load this page. Try again, or come back in a moment.",
  appText: "We couldn't load Archipelago. Try again in a moment.",
  tryAgain: 'Try again',
};
const uk = {
  title: 'Щось пішло не так',
  pageTitle: 'Щось пішло не так · Archipelago',
  pageText: 'Не вдалося завантажити цю сторінку. Спробуйте ще раз або поверніться за хвилину.',
  appText: 'Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.',
  tryAgain: 'Спробувати ще раз',
};

describe('AppErrorPage', () => {
  it('renders without a provider: logo, title, sentence, one button (AC-3)', () => {
    const doc = new DOMParser().parseFromString(
      renderToStaticMarkup(
        <AppErrorPage appName="Archipelago" messages={en} onTryAgain={vi.fn()} />,
      ),
      'text/html',
    );

    const card = doc.querySelector('main .card');
    expect(card?.textContent).toContain('Archipelago');
    expect(doc.querySelector('h1')?.textContent).toBe('Something went wrong');
    expect(card?.textContent).toContain("We couldn't load Archipelago. Try again in a moment.");
    expect(doc.querySelectorAll('button')).toHaveLength(1);
    expect(doc.querySelector('button')?.textContent).toBe('Try again');
    expect(doc.querySelector('title')?.textContent).toBe('Something went wrong · Archipelago');
  });

  it('has no language toggle, link or shell (AC-3)', () => {
    const doc = new DOMParser().parseFromString(
      renderToStaticMarkup(
        <AppErrorPage appName="Archipelago" messages={en} onTryAgain={vi.fn()} />,
      ),
      'text/html',
    );

    expect(doc.querySelector('[role="group"]')).toBeNull();
    expect(doc.querySelector('a')).toBeNull();
    expect(doc.querySelector('nav')).toBeNull();
    expect(doc.querySelector('aside')).toBeNull();
  });

  it('calls onTryAgain when Try again is pressed (AC-3)', async () => {
    const user = userEvent.setup();
    const onTryAgain = vi.fn();
    render(<AppErrorPage appName="Archipelago" messages={en} onTryAgain={onTryAgain} />);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onTryAgain).toHaveBeenCalledOnce();
  });

  it('renders the uk messages it is given (AC-3, AC-5)', () => {
    render(<AppErrorPage appName="Archipelago" messages={uk} onTryAgain={vi.fn()} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Щось пішло не так' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Спробувати ще раз' })).toBeInTheDocument();
  });
});
