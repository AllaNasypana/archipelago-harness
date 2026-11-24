import { EMAIL_VERIFIED_MESSAGE, SESSION_CHANNEL, SIGNED_OUT_MESSAGE } from '../constants';
import type { SessionMessage } from '../types';

function broadcast(message: SessionMessage): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(SESSION_CHANNEL);
  channel.postMessage(message);
  channel.close();
}

/** Tells the other tabs of this browser to leave the signed-in area. */
export function broadcastSignedOut(): void {
  broadcast(SIGNED_OUT_MESSAGE);
}

/** Tells the other tabs of this browser to read the account again. */
export function broadcastEmailVerified(): void {
  broadcast(EMAIL_VERIFIED_MESSAGE);
}

/** Calls `handler` for each `message` from another tab; returns the function that stops listening. */
export function onSessionMessage(message: SessionMessage, handler: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel(SESSION_CHANNEL);
  channel.onmessage = (event: MessageEvent) => {
    if (event.data === message) handler();
  };
  return () => channel.close();
}
