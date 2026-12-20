import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { RoundingInfo } from './rounding-info';

const TEXT = {
  en: {
    name: 'About rounding',
    text: 'Percentages are rounded for display; totals are calculated from exact tracked minutes.',
  },
  uk: {
    name: 'Про округлення',
    text: 'Відсотки округлено для показу; підсумки обчислено з точних записаних хвилин.',
  },
} as const;

function show(locale: 'en' | 'uk' = 'en') {
  const user = userEvent.setup();
  renderWithI18n(
    <>
      <RoundingInfo />
      <button type="button">after</button>
    </>,
    locale,
  );
  return { user, button: screen.getByRole('button', { name: TEXT[locale].name }) };
}
const closed = () => waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());

describe('RoundingInfo (US-06-11-web AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'is a button named "About rounding" that opens the text on keyboard focus in %s (AC-4)',
    async (locale) => {
      const { button } = show(locale);

      button.focus();

      expect(await screen.findByRole('tooltip')).toHaveTextContent(TEXT[locale].text);
      expect(button).toHaveAttribute('type', 'button');
    },
  );

  it('opens the text on hover (AC-4)', async () => {
    const { user, button } = show();

    await user.hover(button);

    expect(await screen.findByRole('tooltip', {}, { timeout: 3000 })).toHaveTextContent(
      TEXT.en.text,
    );
  });

  it('describes the button while open and no longer when closed (AC-4)', async () => {
    const { button } = show();
    expect(button).not.toHaveAttribute('aria-describedby');

    button.focus();
    const tooltip = await screen.findByRole('tooltip');
    const described = button.getAttribute('aria-describedby') as string;
    expect(document.getElementById(described)).toHaveTextContent(TEXT.en.text);
    expect(tooltip).toBeInTheDocument();
  });

  it('opens on a click and closes on the next click, keeping the focus on the button (AC-4)', async () => {
    const { user, button } = show();

    await user.click(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(TEXT.en.text);
    expect(button).toHaveFocus();

    await user.click(button);
    await closed();
    expect(button).toHaveFocus();
  });

  it('closes on Escape and keeps the focus on the button (AC-4)', async () => {
    const { user, button } = show();
    button.focus();
    await screen.findByRole('tooltip');

    await user.keyboard('{Escape}');

    await closed();
    expect(button).toHaveFocus();
  });

  it('closes when the focus that opened it moves away (AC-4)', async () => {
    const { user, button } = show();
    button.focus();
    await screen.findByRole('tooltip');

    await user.tab();

    await closed();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
    expect(button).not.toHaveAttribute('aria-describedby');
  });

  it('closes when the focus moves away after a click opened it (AC-4)', async () => {
    const { user, button } = show();
    await user.click(button);
    await screen.findByRole('tooltip');

    await user.tab();

    await closed();
    expect(button).not.toHaveAttribute('aria-describedby');
  });
});
