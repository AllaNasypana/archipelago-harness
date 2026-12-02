import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/test/render-with-i18n';
import type { Locale, LocaleControl } from '../types';
import { clearLocaleFocus, markLocaleFocus, takeLocaleFocus } from '../utils/pending-locale-focus';
import { useLocaleFocus } from './use-locale-focus';

function Probe({ kind }: { kind: LocaleControl }) {
  const ref = useLocaleFocus(kind);
  return (
    <button type="button" ref={ref}>
      probe
    </button>
  );
}

function renderProbe(kind: LocaleControl, locale: Locale = 'uk') {
  render(
    <TestProviders locale={locale}>
      <Probe kind={kind} />
    </TestProviders>,
  );
  return screen.getByRole('button', { name: 'probe' });
}

beforeEach(() => {
  clearLocaleFocus();
});

describe('useLocaleFocus (AC-1..AC-4)', () => {
  it('focuses its element on mount when its kind and locale are marked, and takes the mark', () => {
    markLocaleFocus({ kind: 'menu', locale: 'uk' });

    expect(renderProbe('menu')).toHaveFocus();
    expect(takeLocaleFocus({ kind: 'menu', locale: 'uk' })).toBe(false);
  });

  it.each([
    ['another kind', { kind: 'toggle', locale: 'uk' }],
    ['another locale', { kind: 'menu', locale: 'en' }],
  ] as const)('does not focus for %s and keeps the mark', (_name, target) => {
    markLocaleFocus(target);

    expect(renderProbe('menu')).not.toHaveFocus();
    expect(takeLocaleFocus(target)).toBe(true);
  });

  it('does not focus when nothing is marked', () => {
    expect(renderProbe('toggle')).not.toHaveFocus();
  });
});
