import { renderToStaticMarkup } from 'react-dom/server';
import GlobalNotFound, { metadata } from './global-not-found';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'font-sans' }),
  Geist_Mono: () => ({ variable: 'font-mono' }),
}));

function renderPage() {
  const html = renderToStaticMarkup(<GlobalNotFound />);
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('global-not-found', () => {
  it('renders without a provider, in English (AC-3)', () => {
    const doc = renderPage();

    expect(doc.documentElement.getAttribute('lang')).toBe('en');
    expect(doc.querySelector('h1')?.textContent).toBe('Page not found');
  });

  it('shows 404, the sentence and a link home inside the auth frame card (AC-3)', () => {
    const doc = renderPage();

    const card = doc.querySelector('main .card');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Archipelago');
    expect(card?.textContent).toContain('404');
    expect(card?.textContent).toContain(
      "The page you are looking for doesn't exist or has been moved.",
    );
    const links = card?.querySelectorAll('a') ?? [];
    expect(links).toHaveLength(1);
    expect(links[0]?.textContent).toBe('Go to home page');
    expect(links[0]?.getAttribute('href')).toBe('/en');
  });

  it('has no language toggle and no shell (AC-3)', () => {
    const doc = renderPage();

    expect(doc.querySelector('[role="group"]')).toBeNull();
    expect(doc.querySelector('nav')).toBeNull();
    expect(doc.querySelector('aside')).toBeNull();
  });

  it('sets the document title with the " · " separator (AC-4)', () => {
    expect(metadata.title).toBe('Page not found · Archipelago');
  });
});
