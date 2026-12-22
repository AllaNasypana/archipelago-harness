import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { Locale } from '@/features/i18n';
import { WizardProgress } from './index';

const TEXTS = {
  en: {
    label: 'Setup steps',
    names: ['Project', 'Goal', 'Weekly Focus'],
    status: { done: 'completed', current: 'current step', coming: 'not started' },
  },
  uk: {
    label: 'Кроки налаштування',
    names: ['Проєкт', 'Ціль', 'Тижневий фокус'],
    status: { done: 'виконано', current: 'поточний крок', coming: 'не розпочато' },
  },
} as const;
const STEP_OF = (locale: Locale, number: number, status: string) =>
  locale === 'en' ? `(step ${number} of 3, ${status})` : `(крок ${number} з 3, ${status})`;

describe.each(['en', 'uk'] as const)('WizardProgress in %s (US-06-13-web AC-2)', (locale) => {
  const t = TEXTS[locale];
  const render = (step: 1 | 2 | 3) => renderWithI18n(<WizardProgress step={step} />, locale);

  it('is a named list of the three steps and has no link (AC-2)', () => {
    render(1);

    const list = screen.getByRole('list', { name: t.label });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    items.forEach((item, index) => expect(item).toHaveTextContent(t.names[index] as string));
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it.each([
    [1, ['current', 'coming', 'coming']],
    [2, ['done', 'current', 'coming']],
    [3, ['done', 'done', 'current']],
  ] as const)(
    'step %i: marks the current step and tells each state in text (AC-2)',
    (step, states) => {
      render(step);

      const items = within(screen.getByRole('list', { name: t.label })).getAllByRole('listitem');
      states.forEach((state, index) => {
        const item = items[index] as HTMLElement;
        expect(item).toHaveTextContent(STEP_OF(locale, index + 1, t.status[state]));
        if (state === 'current') expect(item).toHaveAttribute('aria-current', 'step');
        else expect(item).not.toHaveAttribute('aria-current');
        expect(item.querySelector('svg') !== null).toBe(state === 'done');
      });
    },
  );
});
