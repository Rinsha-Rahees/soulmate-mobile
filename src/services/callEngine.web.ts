import type { CallPeer } from '@/store/callStore';

// Metro selects this implementation in browsers, so native calling packages
// never enter the web bundle. Calling UI is disabled by features.web.ts.
export async function startCall(_params: { conversationId: string; calleeId: string; peer: CallPeer }) {
  throw new Error('Voice calling is available in the mobile app.');
}

export async function acceptCall() {}
export async function declineCall() {}
export async function endCall() {}
export function toggleMute() {}
export function toggleSpeaker() {}
export function startCallListener(_userId: string): () => void {
  return () => {};
}
