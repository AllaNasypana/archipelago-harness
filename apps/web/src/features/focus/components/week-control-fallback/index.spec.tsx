import { renderWithI18n } from '@/test/render-with-i18n';
import { WeekControlFallback } from './index';

describe('WeekControlFallback (US-06-19-web AC-7)', () => {
  it('is three skeleton boxes: arrow, range button, arrow, with no link or button (AC-7)', () => {
    const { container } = renderWithI18n(<WeekControlFallback />);

    expect(container.querySelectorAll('.skeleton')).toHaveLength(3);
    expect(container.querySelector('a, button')).toBeNull();
  });
});
