'use client';

import type { ReactElement } from 'react';
import { useOpening } from '../../hooks/use-opening';
import { ReflectionAnswers } from './reflection-answers';

type YourReflectionProps = { week: string; status: 'pending' | 'finalized' | null };

/** The three answers of a past week. Each opening of the page starts anew. */
export function YourReflection({ week, status }: YourReflectionProps): ReactElement {
  const opening = useOpening();
  return <ReflectionAnswers key={opening} week={week} status={status} />;
}
