import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { ContributionSavedGate } from './contribution-saved-gate';
import { ContributionSavedRegion } from './contribution-saved-region';

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;
const asElement = (node: ReactNode) => node as ReactElement<Props>;
const childrenOf = (element: ReactElement<Props>) =>
  [element.props.children].flat().filter(isValidElement) as ReactElement<Props>[];

describe('ContributionSavedRegion (AC-4, C6)', () => {
  it.each(['en', 'uk'] as const)(
    'is one role="status" div for %s that holds only a Suspense with no fallback around the gate (AC-4)',
    (locale) => {
      const region = asElement(ContributionSavedRegion({ locale }));

      expect(region.type).toBe('div');
      expect(region.props.role).toBe('status');
      const inside = childrenOf(region);
      expect(inside).toHaveLength(1);
      const boundary = inside[0] as ReactElement<Props>;
      expect(boundary.type).toBe(Suspense);
      expect(boundary.props.fallback ?? null).toBeNull();
      const gates = childrenOf(boundary);
      expect(gates).toHaveLength(1);
      expect(gates[0]?.type).toBe(ContributionSavedGate);
      expect(gates[0]?.props.locale).toBe(locale);
    },
  );

  it('is never hidden, so it stays mounted and announces the line when it appears (AC-4, C6)', () => {
    const region = asElement(ContributionSavedRegion({ locale: 'en' }));

    expect(region.props.hidden).toBeUndefined();
    expect(String(region.props.className ?? '')).not.toMatch(/(^|\s)(hidden|invisible)(\s|$)/);
    expect(region.props['aria-hidden']).toBeUndefined();
  });
});
