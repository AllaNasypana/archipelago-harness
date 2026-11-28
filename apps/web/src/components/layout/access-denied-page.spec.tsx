import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AccessDeniedPage } from './access-denied-page';

const TEXTS = {
  en: {
    title: "You don't have access to this page",
    text: 'It belongs to another workspace. Check the link, or go back to your Dashboard.',
    pageTitle: 'Access denied · Archipelago',
    action: 'Go to Dashboard',
  },
  uk: {
    title: 'У вас немає доступу до цієї сторінки',
    text: 'Вона належить іншому робочому простору. Перевірте посилання або поверніться до дашборду.',
    pageTitle: 'Немає доступу · Archipelago',
    action: 'Перейти до дашборду',
  },
} as const;

describe('AccessDeniedPage', () => {
  it.each(['en', 'uk'] as const)(
    'shows the 403 block with one way back to the Dashboard in %s (AC-1)',
    (locale) => {
      renderWithI18n(<AccessDeniedPage />, locale);

      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText('403')).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.getByRole('link', { name: TEXTS[locale].action })).toHaveAttribute(
        'href',
        `/${locale}/dashboard`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows no Project data, header, back link or button in %s (AC-2)',
    (locale) => {
      const { container } = renderWithI18n(<AccessDeniedPage />, locale);

      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.getAllByRole('heading')).toHaveLength(1);
      expect(
        screen.queryByRole('link', { name: getMessages(locale).appShell.nav.projects }),
      ).not.toBeInTheDocument();
      expect(container.textContent).not.toMatch(/priority|description|пріоритет|опис/i);
    },
  );

  it.each(['en', 'uk'] as const)('sets the document title in %s (AC-4)', (locale) => {
    renderWithI18n(<AccessDeniedPage />, locale);

    expect(document.title).toBe(TEXTS[locale].pageTitle);
  });

  it.each(['en', 'uk'] as const)('takes its strings from the %s messages (AC-4)', (locale) => {
    const { accessDenied } = getMessages(locale) as unknown as {
      accessDenied: { title: string; text: string; pageTitle: string };
    };

    expect(accessDenied).toEqual({
      title: TEXTS[locale].title,
      text: TEXTS[locale].text,
      pageTitle: TEXTS[locale].pageTitle,
    });
  });

  it('focuses the Dashboard link with Tab (AC-5)', async () => {
    renderWithI18n(<AccessDeniedPage />, 'en');

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveFocus();
  });
});
