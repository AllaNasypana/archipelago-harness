'use client';

import { useI18n } from '@/features/i18n';
import { WEEKLY_FOCUS_TABS } from '../../constants';

/** The tab names as plain text while the URL is read: their links need its week. */
export function WeekTabsFallback() {
  const { messages } = useI18n();
  const text = messages.focus.page.tabs;

  return (
    <nav aria-label={text.label} className="tab-bar">
      {WEEKLY_FOCUS_TABS.map((id) => (
        <span key={id} className="tab-link">
          {text[id]}
        </span>
      ))}
    </nav>
  );
}
