import { ArrowRight, Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import type { NextStepView } from '../../types';

type NextStepLinkProps = { link: NextStepView['link'] };

/** A creating step is the primary action; a way to a list is not. */
export function NextStepLink({ link }: NextStepLinkProps): ReactElement {
  const { href, label, isCreate } = link;

  return (
    <ButtonLink href={href} variant={isCreate ? 'default' : 'outline'}>
      {isCreate ? <Plus aria-hidden="true" className="size-4" /> : null}
      {label}
      {isCreate ? null : <ArrowRight aria-hidden="true" className="size-4" />}
    </ButtonLink>
  );
}
