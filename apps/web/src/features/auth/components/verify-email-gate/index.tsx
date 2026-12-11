import type { ReactElement } from 'react';
import { readVerifyViewer } from '../../utils/read-verify-viewer';
import { VerifyEmail, type VerifyEmailProps } from './verify-email';

/** Reads the viewer once and hands the client component only the two display booleans. */
export async function VerifyEmailGate({
  query,
}: Pick<VerifyEmailProps, 'query'>): Promise<ReactElement<VerifyEmailProps>> {
  const viewer = await readVerifyViewer();
  return <VerifyEmail query={query} viewer={viewer} />;
}
