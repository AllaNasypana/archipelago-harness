'use client';

import type { ReactElement } from 'react';
import { useOpening } from '../../hooks/use-opening';
import type { FinalizeReview } from '../../types';
import { ReflectionAnswers } from './reflection-answers';

type YourReflectionProps = { week: string; review: FinalizeReview | null };

/** The three answers of a past week. Each opening of the page starts anew. */
export function YourReflection({ week, review }: YourReflectionProps): ReactElement {
  const opening = useOpening();
  return <ReflectionAnswers key={opening} week={week} review={review} />;
}
