'use client';

import { RefreshCw } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useLoadLatest } from '../../hooks/use-load-latest';
import type { UseYourReflection } from '../../types';

type DraftConflictProps = {
  onLoad: UseYourReflection['loadLatest'];
  /** Takes the focus when the button goes while it holds it. */
  headingRef: RefObject<HTMLHeadingElement | null>;
};

/** The banner of answers changed elsewhere, with Load the latest answers. */
export function DraftConflict({ onLoad, headingRef }: DraftConflictProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.answers.conflict;
  const { buttonRef, isLoading, load } = useLoadLatest({ onLoad, headingRef });

  return (
    <Banner
      tone="warning"
      title={text.title}
      description={text.description}
      action={
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          // The label wraps in a narrow banner, and the button grows with it.
          className="h-auto min-h-10 py-2"
          keepFocus
          isLoading={isLoading}
          onClick={load}
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          {text.load}
        </Button>
      }
    />
  );
}
