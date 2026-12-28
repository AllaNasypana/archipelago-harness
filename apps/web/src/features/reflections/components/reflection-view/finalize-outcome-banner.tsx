'use client';

import type { ReactElement } from 'react';
import { Banner } from '@/components/ui/banner';
import { useI18n } from '@/features/i18n';
import type { FinalizeBannerKind } from '../../types';

type FinalizeOutcomeBannerProps = { banner: FinalizeBannerKind };

/** What became of a finalization that did not succeed. */
export function FinalizeOutcomeBanner({ banner }: FinalizeOutcomeBannerProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.finalize.outcome;
  const banners = {
    changed: { tone: 'warning', title: text.changedTitle, description: text.changedText },
    changedOffline: {
      tone: 'warning',
      title: text.changedTitle,
      description: text.changedOfflineText,
    },
    unchecked: { tone: 'warning', title: text.uncheckedTitle, description: text.uncheckedText },
    failed: { tone: 'destructive', title: text.failedTitle, description: text.failedText },
  } as const;

  return <Banner {...banners[banner]} />;
}
