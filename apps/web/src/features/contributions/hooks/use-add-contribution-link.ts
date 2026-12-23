'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent } from 'react';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { ADD_CONTRIBUTION_PARAM } from '../constants';
import { addContributionLinkSchema } from '../schemas/add-contribution-link-schema';

/**
 * Opens Add Contribution when the URL asks for it and `canOpen`, and removes the parameter in
 * every case, so it works once per use. No "done" flag: Strict Mode runs the effect twice and the
 * second run must open again. `null` state lets Next.js update `useSearchParams`; with the current
 * state it ignores the change and the parameter comes back.
 */
export function useAddContributionLink(canOpen: boolean): void {
  const searchParams = useSearchParams();
  const isPresent = searchParams.has(ADD_CONTRIBUTION_PARAM);
  const isValid = Boolean(
    addContributionLinkSchema.parse(searchParamsRecord(searchParams))[ADD_CONTRIBUTION_PARAM],
  );
  const { forgetOpener, handleOpenChange } = useFormDialogValue();

  const open = useEffectEvent(() => {
    // No control of this page opened it, so the close gives the focus to the page title.
    forgetOpener();
    handleOpenChange(true);
  });

  useEffect(() => {
    if (!isPresent) return;
    if (isValid && canOpen) open();
    const url = new URL(window.location.href);
    url.searchParams.delete(ADD_CONTRIBUTION_PARAM);
    window.history.replaceState(null, '', url);
  }, [isPresent, isValid, canOpen]);
}
