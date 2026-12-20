// Call Store — UI-facing state of the single call this device can be in.
// The WebRTC objects themselves live in services/callEngine.ts (they are not
// serialisable and must not trigger renders); this store only holds what the
// overlay needs to draw. Intentionally NOT persisted: a call never survives
// an app restart.
import { create } from 'zustand';

export type CallPhase =
  | 'idle'
  | 'outgoing' // we are calling, other phone ringing
  | 'incoming' // other person is calling us
  | 'connecting' // accepted, media path being established
  | 'active' // audio flowing
  | 'ended'; // brief "call ended / declined / failed" message before returning to idle

export interface CallPeer {
  userId: string;
  name: string;
  photoUrl: string | null;
}

interface CallStore {
  phase: CallPhase;
  callId: string | null;
  conversationId: string | null;
  peer: CallPeer | null;
  muted: boolean;
  speakerOn: boolean;
  connectedAt: number | null;
  /** Human-readable reason shown on the 'ended' screen (also used for errors). */
  endedMessage: string | null;
  endedIsError: boolean;

  set: (patch: Partial<Omit<CallStore, 'set' | 'reset'>>) => void;
  reset: () => void;
}

const initial = {
  phase: 'idle' as CallPhase,
  callId: null,
  conversationId: null,
  peer: null,
  muted: false,
  speakerOn: false,
  connectedAt: null,
  endedMessage: null,
  endedIsError: false,
};

export const useCallStore = create<CallStore>((set) => ({
  ...initial,
  set: (patch) => set(patch),
  reset: () => set({ ...initial }),
}));
