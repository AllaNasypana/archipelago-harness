import { screen } from '@testing-library/react';
import { IMPACT_LOADING } from '@/test/fixtures/goal-impact';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ImpactLoadingLine } from './index';

describe('ImpactLoadingLine (US-06-22-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'is a list item holding the %s loading text as a status (AC-3)',
    (locale) => {
      renderWithI18n(
        <ul>
          <ImpactLoadingLine />
        </ul>,
        locale,
      );

      const status = screen.getByRole('status');
      expect(status).toHaveTextContent(IMPACT_LOADING[locale]);
      expect(status).toHaveClass('text-muted-foreground');
      expect(screen.getByRole('listitem')).toContainElement(status);
    },
  );
});
