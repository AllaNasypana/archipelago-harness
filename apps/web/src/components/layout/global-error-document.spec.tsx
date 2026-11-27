import { usePathname } from 'next/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import { GlobalErrorDocument } from './global-error-document';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

function renderDocument(pathname: string | null, className = 'font-sans h-full') {
  vi.mocked(usePathname).mockReturnValue(pathname as string);
  const html = renderToStaticMarkup(<GlobalErrorDocument className={className} />);
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('GlobalErrorDocument', () => {
  it('renders in uk for a /uk URL, with lang and text (AC-3)', () => {
    const doc = renderDocument('/uk/projects');

    expect(doc.documentElement.getAttribute('lang')).toBe('uk');
    expect(doc.querySelector('h1')?.textContent).toBe('Щось пішло не так');
    expect(doc.querySelector('main .card')?.textContent).toContain(
      'Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.',
    );
    expect(doc.querySelector('button')?.textContent).toBe('Спробувати ще раз');
  });

  it.each([['/en/x'], ['/xx/x'], ['/'], [null]])(
    'renders in en for the pathname %j (AC-3)',
    (pathname) => {
      const doc = renderDocument(pathname);

      expect(doc.documentElement.getAttribute('lang')).toBe('en');
      expect(doc.querySelector('h1')?.textContent).toBe('Something went wrong');
      expect(doc.querySelector('main .card')?.textContent).toContain(
        "We couldn't load Archipelago. Try again in a moment.",
      );
    },
  );

  it('puts className on <html> and renders one button, no toggle or shell (AC-3)', () => {
    const doc = renderDocument('/en/x', 'font-sans h-full');

    expect(doc.documentElement.className).toBe('font-sans h-full');
    expect(doc.querySelectorAll('button')).toHaveLength(1);
    expect(doc.querySelector('[role="group"]')).toBeNull();
    expect(doc.querySelector('nav')).toBeNull();
    expect(doc.querySelector('aside')).toBeNull();
  });
});
