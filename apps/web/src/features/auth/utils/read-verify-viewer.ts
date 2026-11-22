import 'server-only';
import { getAccount } from '@/lib/api/get-account';
import type { VerifyViewer } from '../types';

const signedOut: VerifyViewer = { isSignedIn: false, isEmailVerified: false };

/** Never redirects, ends no session and never throws: any failed read is a signed-out viewer (C8). */
export async function readVerifyViewer(): Promise<VerifyViewer> {
  try {
    const result = await getAccount();
    return result.ok ? { isSignedIn: true, isEmailVerified: result.data.emailVerified } : signedOut;
  } catch {
    return signedOut;
  }
}
