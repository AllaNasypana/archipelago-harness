'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  getDocumentHidden,
  getServerDocumentHidden,
  subscribeDocumentHidden,
} from '@/lib/utils/document-hidden';
import { getRevision } from './get-revision';
import { getOnline, getServerOnline, subscribeOnline } from './network-online';

export const REVISION_POLL_MS = 5_000;

export type RevisionAnswer = (revision: string | null) => void;

/**
 * Reads the Workspace revision every `REVISION_POLL_MS` while the tab is visible and online
 * (D-05-24). `startPoll` runs at each tick: `null` skips it, else the returned handler gets the
 * answer, unless the tab left or the poll stopped meanwhile. One poll is in flight at most.
 */
export function useRevisionPoll(startPoll: () => RevisionAnswer | null): void {
  const hidden = useSyncExternalStore(
    subscribeDocumentHidden,
    getDocumentHidden,
    getServerDocumentHidden,
  );
  const online = useSyncExternalStore(subscribeOnline, getOnline, getServerOnline);
  const isActive = !hidden && online;
  const latestStartPoll = useRef(startPoll);
  const inFlight = useRef(false);

  useEffect(() => {
    latestStartPoll.current = startPoll;
  });

  useEffect(() => {
    if (!isActive) return;
    let live = true;
    const timer = setInterval(() => {
      if (inFlight.current) return;
      const answer = latestStartPoll.current();
      if (!answer) return;
      inFlight.current = true;
      void getRevision().then((revision) => {
        inFlight.current = false;
        if (live) answer(revision);
      });
    }, REVISION_POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [isActive]);
}
